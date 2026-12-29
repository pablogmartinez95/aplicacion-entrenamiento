import { Ejercicio, limpiarNombre, normalizarNombre } from '../core/ejercicio';
import { Ciclo } from '../core/ciclo';
import { Dia, DIAS } from '../core/fecha';
import {
  ContenidoPlan,
  EjercicioPlanificado,
  ErrorEjercicioPlanificado,
  Rango,
  Rutina,
  validarPlan,
  validarPlanificado,
} from '../core/plan';
import { Progresion } from '../core/sugerencia';

export const FORMATO_PLAN = 'openfit.plan-entrenamiento';
export const VERSION_FORMATO = 1;
export const LARGO_NOMBRE_PLAN = 80;
export const LARGO_NOMBRE_RUTINA = 60;

export type ClaveErrorImportacion =
  | ErrorEjercicioPlanificado
  | 'sin-json'
  | 'json'
  | 'version'
  | 'nombre'
  | 'progresion'
  | 'ciclo'
  | 'sin-rutinas'
  | 'rutina'
  | 'rutina-sin-nombre'
  | 'rutina-nombre-largo'
  | 'dia'
  | 'rutina-vacia'
  | 'ejercicio-sin-nombre'
  | 'rir-y-rpe'
  | 'por-lado';

export interface ErrorImportacion {
  clave: ClaveErrorImportacion;
  /** Nombre de la rutina o, si no tiene, su número desde 1. */
  rutina?: string | number;
  /** Posición del ejercicio en la rutina, desde 1. */
  ejercicio?: number;
}

/** Un ejercicio del plan que no está en el catálogo ni entre los propios. */
export interface Pendiente {
  /** Lo que ocupa el lugar del `ejercicioId` hasta que el usuario elija uno. */
  clave: string;
  nombre: string;
}

export interface PlanImportado {
  nombre: string;
  contenido: ContenidoPlan;
  pendientes: Pendiente[];
}

export type ResultadoImportacion = { plan: PlanImportado } | { errores: ErrorImportacion[] };

type Objeto = Record<string, unknown>;

function esObjeto(valor: unknown): valor is Objeto {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** Los chats suelen escribir `null` en lo que no usan: cuenta como ausente. */
function ausente(valor: unknown): valor is null | undefined {
  return valor === null || valor === undefined;
}

/** Posición de la llave que cierra la de `inicio`, sin contar las que van dentro de un texto. */
function cierre(texto: string, inicio: number): number {
  let abiertas = 0;
  let enTexto = false;
  for (let i = inicio; i < texto.length; i++) {
    const c = texto[i];
    if (enTexto) {
      if (c === '\\') {
        i++;
      } else if (c === '"') {
        enTexto = false;
      }
    } else if (c === '"') {
      enTexto = true;
    } else if (c === '{') {
      abiertas++;
    } else if (c === '}' && --abiertas === 0) {
      return i;
    }
  }
  return -1;
}

/**
 * El plan dentro de una respuesta de chat, aunque venga con texto alrededor. Si
 * hay varios, el último: suele ser la versión final.
 */
export function extraerJson(texto: string): Objeto | null {
  let plan: Objeto | null = null;
  let inicio = texto.indexOf('{');
  while (inicio !== -1) {
    const fin = cierre(texto, inicio);
    let leido: unknown = null;
    if (fin !== -1) {
      try {
        leido = JSON.parse(texto.slice(inicio, fin + 1));
      } catch {
        // No era JSON: se sigue buscando desde la llave siguiente.
      }
    }
    if (esObjeto(leido) && leido['formato'] === FORMATO_PLAN) {
      plan = leido;
    }
    inicio = texto.indexOf('{', (leido === null ? inicio : fin) + 1);
  }
  return plan;
}

function leerTexto(valor: unknown): string {
  return typeof valor === 'string' ? limpiarNombre(valor) : '';
}

/** `NaN` si no es un número, para que la validación lo rechace. */
function leerNumero(valor: unknown): number {
  return typeof valor === 'number' ? valor : NaN;
}

/** `[mínimo, máximo]`; un número suelto vale por los dos. */
function leerRango(valor: unknown, soloEnteros: boolean): Rango {
  const partes = Array.isArray(valor) ? valor : [valor, valor];
  const validas =
    partes.length === 2 &&
    partes.every((n) => typeof n === 'number' && (!soloEnteros || Number.isInteger(n)));
  return validas ? [partes[0] as number, partes[1] as number] : [NaN, NaN];
}

function leerRangoOpcional(valor: unknown, soloEnteros: boolean): Rango | null {
  return ausente(valor) ? null : leerRango(valor, soloEnteros);
}

/** `null` si no se entiende. */
function leerProgresion(valor: unknown): Progresion | null {
  if (!esObjeto(valor)) {
    return null;
  }
  const { tipo, incrementoKg } = valor;
  if (tipo === 'semanal') {
    return typeof incrementoKg === 'number' && incrementoKg > 0 ? { tipo, incrementoKg } : null;
  }
  return tipo === 'ninguna' || tipo === 'repeticiones-rir' || tipo === 'repeticiones'
    ? { tipo }
    : null;
}

function leerCiclo(valor: unknown): Ciclo | null {
  if (!esObjeto(valor)) {
    return null;
  }
  const { semanas, descarga } = valor;
  if (!ausente(descarga) && !esObjeto(descarga)) {
    return null;
  }
  const ciclo: Ciclo = {
    semanas: leerNumero(semanas),
    descarga: ausente(descarga)
      ? null
      : {
          semana: leerNumero(descarga['semana']),
          reduccionSeries: leerNumero(descarga['reduccionSeries']),
          rir: leerRango(descarga['rir'], false),
        },
  };
  const vacio: ContenidoPlan = { progresion: { tipo: 'ninguna' }, ciclo, rutinas: [] };
  return validarPlan('-', vacio, false) === null ? ciclo : null;
}

function leerDia(valor: unknown): Dia | null {
  const buscado = normalizarNombre(leerTexto(valor));
  return DIAS.find((dia) => dia === buscado) ?? null;
}

/** Asocia por id y, si no, por nombre exacto; lo que no coincide queda pendiente. */
function asociador(ejercicios: readonly Ejercicio[]) {
  const ids = new Set(ejercicios.map((e) => e.id));
  const porNombre = new Map(ejercicios.map((e) => [normalizarNombre(e.nombre), e.id]));
  const pendientes = new Map<string, Pendiente>();

  return {
    pendientes,
    asociar(id: string, nombre: string): string {
      const buscado = normalizarNombre(nombre);
      const encontrado = ids.has(id)
        ? id
        : (porNombre.get(buscado) ?? (ids.has(nombre) ? nombre : undefined));
      if (encontrado !== undefined) {
        return encontrado;
      }
      const repetido = buscado || normalizarNombre(id);
      let pendiente = pendientes.get(repetido);
      if (!pendiente) {
        pendiente = { clave: nombre || id, nombre: nombre || id };
        pendientes.set(repetido, pendiente);
      }
      return pendiente.clave;
    },
  };
}

/** Valida la respuesta del chat y la convierte en un plan, o explica todo lo que falla. */
export function leerPlan(texto: string, ejercicios: readonly Ejercicio[]): ResultadoImportacion {
  const json = extraerJson(texto);
  if (json === null) {
    return { errores: [{ clave: texto.includes(FORMATO_PLAN) ? 'json' : 'sin-json' }] };
  }
  if (json['version'] !== VERSION_FORMATO) {
    return { errores: [{ clave: 'version' }] };
  }

  const errores: ErrorImportacion[] = [];
  const { asociar, pendientes } = asociador(ejercicios);

  const nombre = leerTexto(json['nombre']);
  if (nombre === '' || nombre.length > LARGO_NOMBRE_PLAN) {
    errores.push({ clave: 'nombre' });
  }

  let progresion: Progresion = { tipo: 'ninguna' };
  if (!ausente(json['progresion'])) {
    const leida = leerProgresion(json['progresion']);
    if (leida) {
      progresion = leida;
    } else {
      errores.push({ clave: 'progresion' });
    }
  }

  let ciclo: Ciclo | null = null;
  if (!ausente(json['ciclo'])) {
    ciclo = leerCiclo(json['ciclo']);
    if (!ciclo) {
      errores.push({ clave: 'ciclo' });
    }
  }

  const leerEjercicio = (
    valor: unknown,
    lugar: Required<Pick<ErrorImportacion, 'rutina' | 'ejercicio'>>,
  ): EjercicioPlanificado | null => {
    const fallar = (clave: ClaveErrorImportacion) => {
      errores.push({ clave, ...lugar });
    };
    const datos = esObjeto(valor) ? valor : {};
    const id = leerTexto(datos['ejercicioId']);
    const titulo = leerTexto(datos['nombre']);
    if (id === '' && titulo === '') {
      fallar('ejercicio-sin-nombre');
      return null;
    }
    const { rir, rpe, porLado } = datos;
    if (!ausente(rir) && !ausente(rpe)) {
      fallar('rir-y-rpe');
      return null;
    }
    if (!ausente(porLado) && typeof porLado !== 'boolean') {
      fallar('por-lado');
      return null;
    }
    let propia: Progresion | null = null;
    if (!ausente(datos['progresion'])) {
      propia = leerProgresion(datos['progresion']);
      if (!propia) {
        fallar('progresion');
        return null;
      }
    }

    const escala = !ausente(rir) ? 'rir' : !ausente(rpe) ? 'rpe' : null;
    const planificado: EjercicioPlanificado = {
      ejercicioId: asociar(id, titulo),
      series: leerNumero(datos['series']),
      repeticiones: leerRangoOpcional(datos['repeticiones'], true),
      duracionSeg: leerRangoOpcional(datos['duracionSeg'], true),
      porLado: porLado === true,
      esfuerzo: escala && { escala, rango: leerRango(datos[escala], false) },
      descansoSeg: leerRangoOpcional(datos['descansoSeg'], true),
      progresion: propia,
    };
    const invalido = validarPlanificado(planificado);
    if (invalido) {
      fallar(invalido);
      return null;
    }
    return planificado;
  };

  const lista = Array.isArray(json['rutinas']) ? (json['rutinas'] as unknown[]) : [];
  if (lista.length === 0) {
    errores.push({ clave: 'sin-rutinas' });
  }
  const rutinas: Rutina[] = [];
  lista.forEach((valor, indice) => {
    if (!esObjeto(valor)) {
      errores.push({ clave: 'rutina', rutina: indice + 1 });
      return;
    }
    const titulo = leerTexto(valor['nombre']);
    const rutina = titulo || indice + 1;
    if (titulo === '') {
      errores.push({ clave: 'rutina-sin-nombre', rutina });
    } else if (titulo.length > LARGO_NOMBRE_RUTINA) {
      errores.push({ clave: 'rutina-nombre-largo', rutina });
    }
    const dia = leerDia(valor['dia']);
    if (!dia) {
      errores.push({ clave: 'dia', rutina });
    }
    const previstos = Array.isArray(valor['ejercicios']) ? (valor['ejercicios'] as unknown[]) : [];
    if (previstos.length === 0) {
      errores.push({ clave: 'rutina-vacia', rutina });
    }
    rutinas.push({
      clave: crypto.randomUUID(),
      nombre: titulo,
      dia: dia ?? 'lunes',
      ejercicios: previstos
        .map((e, posicion) => leerEjercicio(e, { rutina, ejercicio: posicion + 1 }))
        .filter((e) => e !== null),
    });
  });

  return errores.length > 0
    ? { errores }
    : {
        plan: {
          nombre,
          contenido: { progresion, ciclo, rutinas },
          pendientes: [...pendientes.values()],
        },
      };
}

/** Cambia cada pendiente por el ejercicio que eligió el usuario. */
export function resolverPendientes(
  contenido: ContenidoPlan,
  elegidos: ReadonlyMap<string, string>,
): ContenidoPlan {
  return {
    ...contenido,
    rutinas: contenido.rutinas.map((rutina) => ({
      ...rutina,
      ejercicios: rutina.ejercicios.map((e) => ({
        ...e,
        ejercicioId: elegidos.get(e.ejercicioId) ?? e.ejercicioId,
      })),
    })),
  };
}
