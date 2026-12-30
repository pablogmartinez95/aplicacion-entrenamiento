import { ValorSql } from './base-datos';
import { MIGRACIONES } from './migraciones';

export const FORMATO = 'openfit.datos';
export const VERSION_FORMATO = 1;
/** La última migración: con ella se escriben las copias. */
export const ESQUEMA = MIGRACIONES[MIGRACIONES.length - 1].toVersion;

/**
 * Las tablas, de la referenciada a la que referencia, y la migración que creó cada una.
 * Una tabla nueva se agrega aquí; si no, no entra en las copias.
 */
export const TABLAS = [
  { nombre: 'ajuste', desde: 1 },
  { nombre: 'perfil', desde: 7 },
  { nombre: 'ejercicio', desde: 2 },
  { nombre: 'equipo', desde: 4 },
  { nombre: 'plan', desde: 3 },
  { nombre: 'plan_version', desde: 3 },
  { nombre: 'rutina', desde: 3 },
  { nombre: 'ejercicio_planificado', desde: 3 },
  { nombre: 'registro_diario', desde: 4 },
  { nombre: 'sesion', desde: 4 },
  { nombre: 'sesion_ejercicio', desde: 4 },
  { nombre: 'serie', desde: 4 },
] as const;

export type Tabla = (typeof TABLAS)[number]['nombre'];

/** Una columna del esquema actual, como la describe `pragma_table_info`. */
export interface Columna {
  nombre: string;
  tipo: string;
  obligatoria: boolean;
  conDefecto: boolean;
}

export type Fila = Record<string, ValorSql>;

export interface Copia {
  formato: typeof FORMATO;
  version: number;
  esquema: number;
  /** Momento en que se exportó, en formato ISO. */
  fecha: string;
  tablas: Record<Tabla, Fila[]>;
}

/** `version` es una copia hecha con una app más nueva. */
export type ErrorCopia = 'json' | 'formato' | 'version' | 'danado';

export type Lectura = { copia: Copia } | { error: ErrorCopia };

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function valorValido(valor: unknown, columna: Columna): boolean {
  if (valor === null) {
    return !columna.obligatoria;
  }
  // SQLite puede guardar decimales en una columna entera, así que solo se distingue texto de número.
  return columna.tipo === 'TEXT' ? typeof valor === 'string' : Number.isFinite(valor);
}

/** La fila con sus columnas en el orden del esquema, o `null` si no encaja en él. */
function leerFila(fila: unknown, columnas: Columna[], actual: boolean): Fila | null {
  if (!esObjeto(fila) || Object.keys(fila).some((k) => !columnas.some((c) => c.nombre === k))) {
    return null;
  }
  const leida: Fila = {};
  for (const columna of columnas) {
    if (!Object.hasOwn(fila, columna.nombre)) {
      // Solo una copia anterior puede no tener una columna, y entonces vale su valor por defecto.
      if (actual || (columna.obligatoria && !columna.conDefecto)) {
        return null;
      }
      continue;
    }
    const valor = fila[columna.nombre];
    if (!valorValido(valor, columna)) {
      return null;
    }
    leida[columna.nombre] = valor as ValorSql;
  }
  return leida;
}

/** Interpreta y valida un archivo exportado. No descarta nada en silencio. */
export function leerCopia(texto: string, columnas: Record<Tabla, Columna[]>): Lectura {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { error: 'json' };
  }
  if (!esObjeto(datos) || datos['formato'] !== FORMATO) {
    return { error: 'formato' };
  }
  const { version, esquema, fecha, tablas } = datos;
  if (!Number.isInteger(version) || !Number.isInteger(esquema)) {
    return { error: 'danado' };
  }
  if ((version as number) > VERSION_FORMATO || (esquema as number) > ESQUEMA) {
    return { error: 'version' };
  }
  if (
    version !== VERSION_FORMATO ||
    (esquema as number) < 1 ||
    typeof fecha !== 'string' ||
    Number.isNaN(Date.parse(fecha)) ||
    !esObjeto(tablas) ||
    Object.keys(tablas).some((k) => !TABLAS.some((t) => t.nombre === k))
  ) {
    return { error: 'danado' };
  }

  const leidas = {} as Copia['tablas'];
  for (const { nombre, desde } of TABLAS) {
    const filas = Object.hasOwn(tablas, nombre) ? tablas[nombre] : undefined;
    if (filas === undefined && desde > (esquema as number)) {
      leidas[nombre] = [];
      continue;
    }
    if (!Array.isArray(filas)) {
      return { error: 'danado' };
    }
    const validas = filas.map((fila) => leerFila(fila, columnas[nombre], esquema === ESQUEMA));
    if (validas.includes(null)) {
      return { error: 'danado' };
    }
    leidas[nombre] = validas as Fila[];
  }
  return {
    copia: { formato: FORMATO, version, esquema: esquema as number, fecha, tablas: leidas },
  };
}
