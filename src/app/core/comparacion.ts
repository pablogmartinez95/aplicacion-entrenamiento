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

export interface Referencia {
  fecha: string;
  series: Serie[];
}

/**
 * Las series de la última vez y su fecha: en la misma rutina o, si el ejercicio es un
 * sustituto, en cualquier sesión. `null` si no hay antecedentes.
 */
export function buscarReferencia(
  anteriores: Sesion[],
  contexto: Contexto,
  { rutinaId, esSustituto = false }: { rutinaId: string | null; esSustituto?: boolean },
): Referencia | null {
  const recientes = anteriores
    .filter((sesion) => esSustituto || sesion.rutinaId === rutinaId)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  for (const sesion of recientes) {
    const series = seriesComparables(sesion, contexto);
    if (series.length > 0) {
      return { fecha: sesion.fecha, series };
    }
  }
  return null;
}

/**
 * El equipo de la última vez: primero en la misma rutina, como la referencia, y si no en
 * cualquier sesión. `null` si fue sin equipo o no hay antecedentes.
 */
export function ultimoEquipo(
  anteriores: Sesion[],
  { ejercicioId, tipoEjercicio }: Omit<Contexto, 'equipoId'>,
  { rutinaId, esSustituto = false }: { rutinaId: string | null; esSustituto?: boolean },
): string | null {
  const recientes = [...anteriores].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const usado = (sesiones: Sesion[]) =>
    sesiones
      .flatMap((sesion) => sesion.ejercicios)
      .find((e) => e.ejercicioId === ejercicioId && e.tipoEjercicio === tipoEjercicio);
  const enLaRutina = esSustituto
    ? undefined
    : usado(recientes.filter((sesion) => sesion.rutinaId === rutinaId));
  return (enLaRutina ?? usado(recientes))?.equipoId ?? null;
}

export interface FilaConReferencia<S extends Serie> {
  /** `null` si de la última vez queda una serie por hacer. */
  serie: S | null;
  anterior: Serie | null;
}

/**
 * Pone cada serie de hoy al lado de la que ocupaba su lugar la última vez.
 * Los calentamientos no tienen referencia ni ocupan lugar.
 */
export function emparejarReferencia<S extends Serie>(
  series: S[],
  referencia: Serie[],
): FilaConReferencia<S>[] {
  let lugar = 0;
  const hechas = series.map((serie) => ({
    serie,
    anterior: esEfectiva(serie) ? (referencia[lugar++] ?? null) : null,
  }));
  return [...hechas, ...referencia.slice(lugar).map((anterior) => ({ serie: null, anterior }))];
}
