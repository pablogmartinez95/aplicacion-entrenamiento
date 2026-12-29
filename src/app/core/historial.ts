import { Contexto, sonComparables } from './comparacion';
import { mejoresMarcas, recordsNuevos, TipoRecord } from './records';
import { Serie, Sesion } from './serie';

/** Una sesión terminada del historial. */
export interface SesionAnterior extends Sesion {
  id: string;
  /** Momento en que empezó, en formato ISO. */
  inicio: string;
  rutinaNombre: string;
}

export interface RecordsDeEjercicio {
  contexto: Contexto;
  records: { tipo: TipoRecord; valor: number; anterior: number }[];
}

/** Lo que se superó en la sesión respecto de las que empezaron antes. */
export function recordsDeSesion(
  sesion: Sesion & { inicio: string },
  historial: SesionAnterior[],
): RecordsDeEjercicio[] {
  const previas = historial.filter((otra) => otra.inicio < sesion.inicio);
  return contextosDistintos(sesion.ejercicios).flatMap((contexto) => {
    const antes = mejoresMarcas(previas, contexto);
    const ahora = mejoresMarcas([sesion], contexto);
    const records = recordsNuevos(antes, ahora).map((tipo) => ({
      tipo,
      valor: ahora[tipo]!,
      anterior: antes[tipo]!,
    }));
    return records.length > 0 ? [{ contexto, records }] : [];
  });
}

/** Con qué equipo y tipo se hizo el ejercicio, empezando por lo más reciente. */
export function contextosUsados(sesiones: SesionAnterior[], ejercicioId: string): Contexto[] {
  return contextosDistintos(
    recientes(sesiones)
      .flatMap((sesion) => sesion.ejercicios)
      .filter((e) => e.ejercicioId === ejercicioId && e.series.length > 0),
  );
}

/** Todas las series del contexto en la sesión, también las de calentamiento. */
export function seriesDe(sesion: Sesion, contexto: Contexto): Serie[] {
  return sesion.ejercicios.filter((e) => sonComparables(e, contexto)).flatMap((e) => e.series);
}

/** Cada rutina con su nombre más reciente. */
export function rutinasUsadas(sesiones: SesionAnterior[]): { clave: string; nombre: string }[] {
  const nombres = new Map<string, string>();
  for (const { rutinaId, rutinaNombre } of recientes(sesiones)) {
    if (rutinaId !== null && !nombres.has(rutinaId)) {
      nombres.set(rutinaId, rutinaNombre);
    }
  }
  return [...nombres].map(([clave, nombre]) => ({ clave, nombre }));
}

function recientes(sesiones: SesionAnterior[]): SesionAnterior[] {
  return [...sesiones].sort((a, b) => b.inicio.localeCompare(a.inicio));
}

function contextosDistintos(ejercicios: Contexto[]): Contexto[] {
  const contextos: Contexto[] = [];
  for (const { ejercicioId, equipoId, tipoEjercicio } of ejercicios) {
    const contexto = { ejercicioId, equipoId, tipoEjercicio };
    if (!contextos.some((otro) => sonComparables(otro, contexto))) {
      contextos.push(contexto);
    }
  }
  return contextos;
}
