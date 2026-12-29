/**
 * Códigos para pasar un plan o una rutina a otra persona, sin servidor: el código
 * lleva todo adentro, como el mismo JSON que se importa desde un chat, comprimido.
 *
 * `PLAN-<datos>-<verificación>` o `RUTINA-<datos>-<verificación>`.
 */
import {
  Ejercicio,
  GRUPOS_MUSCULARES,
  GrupoMuscular,
  normalizarNombre,
  TIPOS_EJERCICIO,
} from '../core/ejercicio';
import { ContenidoPlan, EjercicioPlanificado, validarPlan } from '../core/plan';
import { TipoEjercicio } from '../core/serie';
import { FORMATO_PLAN, leerPlan, PlanImportado, VERSION_FORMATO } from './plan-importado';

export type TipoCompartido = 'plan' | 'rutina';

const PREFIJOS: Record<TipoCompartido, string> = { plan: 'PLAN', rutina: 'RUTINA' };
/** Muy por encima de un plan real: evita trabarse con un texto enorme. */
const LARGO_MAXIMO = 100_000;
const BYTES_MAXIMOS = 1_000_000;

/** Lo necesario para recrear un ejercicio propio de quien compartió. */
export interface EjercicioCompartido {
  nombre: string;
  tipo: TipoEjercicio;
  grupo: GrupoMuscular;
}

export interface Compartido {
  tipo: TipoCompartido;
  plan: PlanImportado;
  /** Datos de los pendientes que eran propios, por la clave del pendiente. */
  propios: Map<string, EjercicioCompartido>;
}

export type ErrorCodigo = 'sin-codigo' | 'danado' | 'contenido';

/** FNV-1a de 32 bits: detecta un código cortado o alterado; no es una firma. */
function verificacion(texto: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    hash = Math.imul(hash ^ texto.charCodeAt(i), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

async function transformar(
  datos: Uint8Array<ArrayBuffer>,
  flujo: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  const escritor = flujo.writable.getWriter();
  // Un error se recibe al leer; acá solo se evita que quede sin atender.
  escritor.write(datos).catch(() => undefined);
  escritor.close().catch(() => undefined);

  const lector = flujo.readable.getReader();
  const partes: number[] = [];
  for (let parte = await lector.read(); !parte.done; parte = await lector.read()) {
    for (const byte of parte.value as Uint8Array) {
      partes.push(byte);
    }
    if (partes.length > BYTES_MAXIMOS) {
      await lector.cancel();
      throw new Error('El código es demasiado grande');
    }
  }
  return Uint8Array.from(partes);
}

async function comprimir(texto: string): Promise<string> {
  const bytes = await transformar(
    new TextEncoder().encode(texto),
    new CompressionStream('deflate-raw'),
  );
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function descomprimir(datos: string): Promise<string> {
  const binario = atob(datos.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(await transformar(bytes, new DecompressionStream('deflate-raw')));
}

function escribirEjercicio(e: EjercicioPlanificado, ejercicios: ReadonlyMap<string, Ejercicio>) {
  return {
    ejercicioId: e.ejercicioId,
    nombre: ejercicios.get(e.ejercicioId)?.nombre,
    series: e.series,
    repeticiones: e.repeticiones ?? undefined,
    duracionSeg: e.duracionSeg ?? undefined,
    porLado: e.porLado || undefined,
    [e.esfuerzo?.escala ?? 'rir']: e.esfuerzo?.rango,
    descansoSeg: e.descansoSeg ?? undefined,
    progresion: e.progresion ?? undefined,
  };
}

/**
 * `ejercicios` incluye los eliminados, que el plan puede seguir usando. Devuelve
 * `null` si está incompleto o tiene datos que quien lo reciba no podría cargar.
 */
export async function crearCodigo(
  tipo: TipoCompartido,
  nombre: string,
  contenido: ContenidoPlan,
  ejercicios: readonly Ejercicio[],
): Promise<string | null> {
  if (validarPlan(nombre, contenido, true) !== null) {
    return null;
  }
  const porId = new Map(ejercicios.map((e) => [e.id, e]));
  const usados = new Set(contenido.rutinas.flatMap((r) => r.ejercicios.map((e) => e.ejercicioId)));
  const json = JSON.stringify({
    formato: FORMATO_PLAN,
    version: VERSION_FORMATO,
    nombre,
    progresion: contenido.progresion,
    ciclo: contenido.ciclo ?? undefined,
    rutinas: contenido.rutinas.map((r) => ({
      nombre: r.nombre,
      dia: r.dia,
      ejercicios: r.ejercicios.map((e) => escribirEjercicio(e, porId)),
    })),
    propios: ejercicios
      .filter((e) => e.propio && usados.has(e.id))
      .map(({ nombre, tipo, grupo }) => ({ nombre, tipo, grupo })),
  });
  if ('errores' in leerPlan(json, ejercicios)) {
    return null;
  }
  const cuerpo = `${PREFIJOS[tipo]}-${await comprimir(json)}`;
  return `${cuerpo}-${verificacion(cuerpo)}`;
}

/**
 * El código dentro de un mensaje, aunque tenga texto alrededor o el chat lo haya
 * partido en varias líneas: vale donde coincide la verificación.
 */
function extraerCodigo(texto: string): { tipo: TipoCompartido; datos: string } | ErrorCodigo {
  const inicio = /(PLAN|RUTINA)-/.exec(texto);
  if (!inicio) {
    return 'sin-codigo';
  }
  const resto = texto.slice(inicio.index, inicio.index + LARGO_MAXIMO);
  for (const final of resto.matchAll(/-\s*([0-9a-f]\s*){8}/g)) {
    const codigo = resto.slice(0, final.index + final[0].length).replace(/\s/g, '');
    const cuerpo = codigo.slice(0, -9);
    if (verificacion(cuerpo) === codigo.slice(-8)) {
      return {
        tipo: inicio[1] === PREFIJOS.plan ? 'plan' : 'rutina',
        datos: cuerpo.slice(inicio[0].length),
      };
    }
  }
  return 'danado';
}

function leerPropios(json: string, plan: PlanImportado): Map<string, EjercicioCompartido> {
  const { propios } = JSON.parse(json) as { propios?: unknown };
  const lista = (Array.isArray(propios) ? propios : []) as Partial<EjercicioCompartido>[];
  const resultado = new Map<string, EjercicioCompartido>();
  for (const { clave, nombre } of plan.pendientes) {
    const propio = lista.find(
      (p) =>
        typeof p?.nombre === 'string' && normalizarNombre(p.nombre) === normalizarNombre(nombre),
    );
    if (
      propio &&
      TIPOS_EJERCICIO.includes(propio.tipo!) &&
      GRUPOS_MUSCULARES.includes(propio.grupo!)
    ) {
      resultado.set(clave, propio as EjercicioCompartido);
    }
  }
  return resultado;
}

/** `ejercicios` son los que se pueden asociar: los vigentes. */
export async function leerCodigo(
  texto: string,
  ejercicios: readonly Ejercicio[],
): Promise<Compartido | { error: ErrorCodigo }> {
  const codigo = extraerCodigo(texto);
  if (typeof codigo === 'string') {
    return { error: codigo };
  }
  let json: string;
  try {
    json = await descomprimir(codigo.datos);
  } catch {
    return { error: 'danado' };
  }
  const resultado = leerPlan(json, ejercicios);
  if (
    'errores' in resultado ||
    (codigo.tipo === 'rutina' && resultado.plan.contenido.rutinas.length !== 1)
  ) {
    return { error: 'contenido' };
  }
  return { tipo: codigo.tipo, plan: resultado.plan, propios: leerPropios(json, resultado.plan) };
}
