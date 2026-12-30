import { numeroDeSemana } from './ciclo';
import { Referencia } from './comparacion';
import type { EjercicioPlanificado } from './plan';
import { esEfectiva, Esfuerzo, Serie, TipoEjercicio } from './serie';

export const INCREMENTO_BARRA_KG = 2.5;

/** Cómo entrena el usuario; de esto depende si se sugiere subir la carga. */
export type Progresion =
  | { tipo: 'ninguna' | 'repeticiones-rir' | 'repeticiones' }
  | { tipo: 'semanal'; incrementoKg: number };

export interface Objetivo {
  /** Series previstas, sin contar calentamientos ni dropsets. */
  series: number;
  repeticiones: [number, number] | null;
  rir: [number, number] | null;
}

export interface Sugerencia {
  /** Cantidad propuesta, o `null` si solo se avisa que se puede subir. */
  incrementoKg: number | null;
}

export interface DatosSugerencia {
  tipoEjercicio: TipoEjercicio;
  progresion: Progresion;
  objetivo: Objetivo;
  /** La última vez que se hizo el ejercicio; ver `buscarReferencia`. */
  referencia: Referencia | null;
  /** Fecha de la sesión para la que se sugiere. */
  fecha: string;
  enDescarga: boolean;
}

/** La progresión del ejercicio gana a la del plan; sin ninguna, no se sugiere. */
export function elegirProgresion(
  delPlan: Progresion | null,
  delEjercicio: Progresion | null,
): Progresion {
  return delEjercicio ?? delPlan ?? { tipo: 'ninguna' };
}

/** Repeticiones en reserva; "más de 2" cuenta como 3. */
export function rirDe(esfuerzo: Esfuerzo): number {
  if ('rpe' in esfuerzo) {
    return 10 - esfuerzo.rpe;
  }
  return esfuerzo.rir === 'mas-de-2' ? 3 : esfuerzo.rir;
}

export function sugerirCarga(datos: DatosSugerencia): Sugerencia | null {
  const { tipoEjercicio, progresion, referencia, fecha, enDescarga } = datos;
  const series = (referencia?.series ?? []).filter(
    (serie) => esEfectiva(serie) && serie.tipo !== 'dropset',
  );
  if (
    progresion.tipo === 'ninguna' ||
    tipoEjercicio === 'sin-carga' ||
    enDescarga ||
    referencia === null ||
    series.length === 0
  ) {
    return null;
  }

  if (progresion.tipo === 'semanal') {
    // Un solo aumento aunque hayan pasado varias semanas.
    return numeroDeSemana(fecha) > numeroDeSemana(referencia.fecha)
      ? { incrementoKg: progresion.incrementoKg }
      : null;
  }

  return objetivoCumplido(series, datos.objetivo, progresion.tipo === 'repeticiones-rir')
    ? { incrementoKg: tipoEjercicio === 'barra' ? INCREMENTO_BARRA_KG : null }
    : null;
}

/** El objetivo de lo planificado; el RPE pasa a RIR, con el rango invertido. */
export function objetivoDe({ series, repeticiones, esfuerzo }: EjercicioPlanificado): Objetivo {
  const rir: [number, number] | null =
    esfuerzo?.escala === 'rpe'
      ? [10 - esfuerzo.rango[1], 10 - esfuerzo.rango[0]]
      : (esfuerzo?.rango ?? null);
  return { series, repeticiones, rir };
}

/**
 * Los kg a anotar al aceptar la sugerencia, a partir de la serie de la última vez que ocupaba
 * el mismo lugar; `null` si no hay qué proponer. En peso corporal son el lastre o, en negativo,
 * la asistencia, así que sumar siempre hace más pesada la serie.
 */
export function kgSugeridos(
  tipoEjercicio: TipoEjercicio,
  sugerencia: Sugerencia | null,
  referencia: Serie | null,
): number | null {
  const incremento = sugerencia?.incrementoKg ?? null;
  if (incremento === null || referencia === null || !esEfectiva(referencia)) {
    return null;
  }
  const kg = tipoEjercicio === 'corporal' ? (referencia.kg ?? 0) : referencia.kg;
  if (referencia.tipo === 'dropset' || kg === null) {
    return null;
  }
  // Evita restos como 7,300000000000001.
  return Math.round((kg + incremento) * 100) / 100;
}

function objetivoCumplido(series: Serie[], objetivo: Objetivo, exigeRir: boolean): boolean {
  const { repeticiones, rir } = objetivo;
  if (repeticiones === null || (exigeRir && rir === null) || series.length < objetivo.series) {
    return false;
  }
  return series.every(
    (serie) =>
      (serie.repeticiones ?? 0) >= repeticiones[1] &&
      (!exigeRir || (serie.esfuerzo !== null && rirDe(serie.esfuerzo) >= rir![0])),
  );
}
