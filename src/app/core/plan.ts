import { Ciclo, esDescarga, semanaDelCiclo, seriesEnDescarga } from './ciclo';
import { Dia } from './fecha';
import { Progresion } from './sugerencia';

export type Rango = [number, number];

export type EscalaEsfuerzo = 'rir' | 'rpe';

export interface EjercicioPlanificado {
  ejercicioId: string;
  series: number;
  /** Cada ejercicio va por repeticiones o por tiempo: uno de los dos es `null`. */
  repeticiones: Rango | null;
  duracionSeg: Rango | null;
  porLado: boolean;
  esfuerzo: { escala: EscalaEsfuerzo; rango: Rango } | null;
  descansoSeg: Rango | null;
  /** `null` usa la del plan. */
  progresion: Progresion | null;
}

export interface Rutina {
  /** No cambia al editar: une la misma rutina entre versiones para comparar sesiones. */
  clave: string;
  nombre: string;
  dia: Dia;
  ejercicios: EjercicioPlanificado[];
}

export interface ContenidoPlan {
  progresion: Progresion;
  ciclo: Ciclo | null;
  rutinas: Rutina[];
}

export const SEMANAS_MAXIMAS = 52;
export const SERIES_MAXIMAS = 20;

export type ErrorEjercicioPlanificado =
  'series' | 'objetivo' | 'esfuerzo' | 'descanso' | 'incremento';

export type ErrorPlan =
  | { tipo: 'nombre-vacio' | 'sin-rutinas' | 'ciclo' | 'incremento' }
  | { tipo: 'rutina-sin-nombre' | 'rutina-vacia' | 'ejercicio'; rutina: number };

export function contenidoVacio(): ContenidoPlan {
  return { progresion: { tipo: 'ninguna' }, ciclo: null, rutinas: [] };
}

function enteroEntre(n: number, minimo: number, maximo: number): boolean {
  return Number.isInteger(n) && n >= minimo && n <= maximo;
}

/** Mínimo y máximo en orden y dentro de los límites. */
function rangoValido([min, max]: Rango, minimo: number, maximo: number): boolean {
  return min >= minimo && max <= maximo && min <= max;
}

function incrementoValido(progresion: Progresion | null): boolean {
  return progresion?.tipo !== 'semanal' || progresion.incrementoKg > 0;
}

export function validarPlanificado(e: EjercicioPlanificado): ErrorEjercicioPlanificado | null {
  if (!enteroEntre(e.series, 1, SERIES_MAXIMAS)) {
    return 'series';
  }
  const objetivos = [e.repeticiones, e.duracionSeg].filter((rango) => rango !== null);
  if (objetivos.length !== 1 || !rangoValido(objetivos[0], 1, 3600)) {
    return 'objetivo';
  }
  if (e.esfuerzo !== null) {
    const minimo = e.esfuerzo.escala === 'rir' ? 0 : 1;
    if (!rangoValido(e.esfuerzo.rango, minimo, 10)) {
      return 'esfuerzo';
    }
  }
  if (e.descansoSeg !== null && !rangoValido(e.descansoSeg, 0, 3600)) {
    return 'descanso';
  }
  return incrementoValido(e.progresion) ? null : 'incremento';
}

function cicloValido({ semanas, descarga }: Ciclo): boolean {
  if (!enteroEntre(semanas, 1, SEMANAS_MAXIMAS)) {
    return false;
  }
  return (
    descarga === null ||
    (enteroEntre(descarga.semana, 1, semanas) &&
      descarga.reduccionSeries >= 0 &&
      descarga.reduccionSeries < 1 &&
      rangoValido(descarga.rir, 0, 10))
  );
}

/**
 * Primer problema del plan, o `null`. Un plan a medio armar se puede guardar;
 * para activarlo, `completo` exige rutinas y que ninguna esté vacía.
 */
export function validarPlan(
  nombre: string,
  contenido: ContenidoPlan,
  completo: boolean,
): ErrorPlan | null {
  if (nombre.trim() === '') {
    return { tipo: 'nombre-vacio' };
  }
  if (!incrementoValido(contenido.progresion)) {
    return { tipo: 'incremento' };
  }
  if (contenido.ciclo !== null && !cicloValido(contenido.ciclo)) {
    return { tipo: 'ciclo' };
  }
  if (completo && contenido.rutinas.length === 0) {
    return { tipo: 'sin-rutinas' };
  }
  for (const [rutina, { nombre: titulo, ejercicios }] of contenido.rutinas.entries()) {
    if (titulo.trim() === '') {
      return { tipo: 'rutina-sin-nombre', rutina };
    }
    if (completo && ejercicios.length === 0) {
      return { tipo: 'rutina-vacia', rutina };
    }
    if (ejercicios.some((e) => validarPlanificado(e) !== null)) {
      return { tipo: 'ejercicio', rutina };
    }
  }
  return null;
}

/** Compara por valor, sin importar el orden de las propiedades. */
export function contenidoIgual(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true;
  }
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false;
  }
  const claves = Object.keys(a);
  return (
    claves.length === Object.keys(b).length &&
    claves.every((clave) =>
      contenidoIgual((a as Record<string, unknown>)[clave], (b as Record<string, unknown>)[clave]),
    )
  );
}

export function rutinasDelDia(contenido: ContenidoPlan, dia: Dia): Rutina[] {
  return contenido.rutinas.filter((rutina) => rutina.dia === dia);
}

/** La rutina como se hace en la semana de descarga: menos series y el RIR indicado. */
export function rutinaEnDescarga(rutina: Rutina, descarga: NonNullable<Ciclo['descarga']>): Rutina {
  return {
    ...rutina,
    ejercicios: rutina.ejercicios.map((e) => ({
      ...e,
      series: seriesEnDescarga(e.series, descarga.reduccionSeries),
      esfuerzo: { escala: 'rir', rango: descarga.rir },
    })),
  };
}

export interface PlanEnFecha {
  /** `null` si el plan no usa ciclo. */
  semana: number | null;
  totalSemanas: number;
  descarga: boolean;
  /** Todas las rutinas, con la descarga aplicada si corresponde. */
  rutinas: Rutina[];
}

/** Cómo queda el plan activo en una fecha. */
export function planEnFecha(
  contenido: ContenidoPlan,
  activacion: string,
  fecha: string,
): PlanEnFecha {
  const { ciclo, rutinas } = contenido;
  const semana = ciclo && semanaDelCiclo(activacion, fecha, ciclo.semanas);
  const descarga = ciclo && semana !== null && esDescarga(semana, ciclo) ? ciclo.descarga : null;
  return {
    semana,
    totalSemanas: ciclo?.semanas ?? 0,
    descarga: descarga !== null,
    rutinas: descarga ? rutinas.map((r) => rutinaEnDescarga(r, descarga)) : rutinas,
  };
}
