import { esEfectiva, EjercicioRealizado, Serie, Sesion } from './serie';

export type Contexto = Pick<EjercicioRealizado, 'ejercicioId' | 'equipoId' | 'tipoEjercicio'>;

export function sonComparables(a: Contexto, b: Contexto): boolean {
  return (
    a.ejercicioId === b.ejercicioId &&
    a.equipoId === b.equipoId &&
    a.tipoEjercicio === b.tipoEjercicio
  );
}

/** Series efectivas comparables de una sesión. */
export function seriesComparables(sesion: Sesion, contexto: Contexto): Serie[] {
  return sesion.ejercicios
    .filter((ejercicio) => sonComparables(ejercicio, contexto))
    .flatMap((ejercicio) => ejercicio.series.filter(esEfectiva));
}

/**
 * Series de la última vez: en la misma rutina o, si el ejercicio es un sustituto,
 * en cualquier sesión. Devuelve `[]` si no hay antecedentes.
 */
export function buscarReferencia(
  anteriores: Sesion[],
  contexto: Contexto,
  { rutinaId, esSustituto = false }: { rutinaId: string | null; esSustituto?: boolean },
): Serie[] {
  const recientes = anteriores
    .filter((sesion) => esSustituto || sesion.rutinaId === rutinaId)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  for (const sesion of recientes) {
    const series = seriesComparables(sesion, contexto);
    if (series.length > 0) {
      return series;
    }
  }
  return [];
}
