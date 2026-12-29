import { EjercicioPlanificado, Rutina } from './plan';
import { EjercicioRealizado, Serie, Sesion, TipoEjercicio } from './serie';
import { elegirProgresion, Progresion } from './sugerencia';

export type Medida = 'repeticiones' | 'tiempo';

export interface SerieGuardada extends Serie {
  id: string;
}

export interface EjercicioSesion extends EjercicioRealizado {
  id: string;
  /** Ejercicio planificado al que reemplaza. */
  sustituyeA: string | null;
  omitido: boolean;
  /** Copia de lo planificado al empezar; `null` si se agregó durante la sesión. */
  previsto: EjercicioPlanificado | null;
  series: SerieGuardada[];
}

export interface SesionGuardada extends Sesion {
  id: string;
  /** Momento en que empezó, en formato ISO. */
  inicio: string;
  /** `null` mientras está en curso. */
  duracionSeg: number | null;
  planId: string | null;
  rutinaNombre: string;
  semana: number | null;
  descarga: boolean;
  pesoCorporalKg: number | null;
  rendimiento: number | null;
  nota: string;
  ejercicios: EjercicioSesion[];
}

export interface DatosInicio {
  planId: string;
  progresion: Progresion;
  /** Con la descarga ya aplicada, si corresponde. */
  rutina: Rutina;
  semana: number | null;
  descarga: boolean;
  fecha: string;
  inicio: string;
  pesoCorporalKg: number | null;
  tipoDe: (ejercicioId: string) => TipoEjercicio;
}

/** La sesión nueva, con una copia de lo planificado para que editar el plan no la cambie. */
export function prepararSesion(datos: DatosInicio): SesionGuardada {
  const { rutina, tipoDe } = datos;
  return {
    id: crypto.randomUUID(),
    fecha: datos.fecha,
    inicio: datos.inicio,
    duracionSeg: null,
    planId: datos.planId,
    rutinaId: rutina.clave,
    rutinaNombre: rutina.nombre,
    semana: datos.semana,
    descarga: datos.descarga,
    pesoCorporalKg: datos.pesoCorporalKg,
    rendimiento: null,
    nota: '',
    ejercicios: rutina.ejercicios.map((e) => ({
      ...ejercicioNuevo(e.ejercicioId, tipoDe(e.ejercicioId)),
      previsto: { ...e, progresion: elegirProgresion(datos.progresion, e.progresion) },
    })),
  };
}

export function ejercicioNuevo(ejercicioId: string, tipoEjercicio: TipoEjercicio): EjercicioSesion {
  return {
    id: crypto.randomUUID(),
    ejercicioId,
    tipoEjercicio,
    equipoId: null,
    sustituyeA: null,
    omitido: false,
    previsto: null,
    series: [],
  };
}

/** El mismo lugar de la sesión con otro ejercicio; el equipo era del anterior. */
export function sustituir(
  actual: EjercicioSesion,
  ejercicioId: string,
  tipoEjercicio: TipoEjercicio,
): EjercicioSesion {
  const planificado = actual.previsto?.ejercicioId;
  return {
    ...actual,
    ejercicioId,
    tipoEjercicio,
    equipoId: null,
    omitido: false,
    sustituyeA: planificado && planificado !== ejercicioId ? planificado : null,
  };
}

export type ErrorSerie = 'medida' | 'kg' | 'distancia';

export function validarSerie(tipo: TipoEjercicio, serie: Serie): ErrorSerie | null {
  const { repeticiones, duracionSeg, kg, distanciaM } = serie;
  // Cero repeticiones es un intento fallido y se anota; cero segundos, no.
  const repeticionesValidas =
    repeticiones === null || (Number.isInteger(repeticiones) && repeticiones >= 0);
  const duracionValida = duracionSeg === null || duracionSeg > 0;
  if ((repeticiones === null && duracionSeg === null) || !repeticionesValidas || !duracionValida) {
    return 'medida';
  }
  if (kg !== null && !Number.isFinite(kg)) {
    return 'kg';
  }
  // En peso corporal los kg son lastre o asistencia, y pueden faltar.
  if (tipo !== 'corporal' && tipo !== 'sin-carga' && (kg === null || kg < 0)) {
    return 'kg';
  }
  return distanciaM == null || distanciaM > 0 ? null : 'distancia';
}

export interface SerieInicial {
  medida: Medida;
  serie: Serie;
}

/** Con qué llega el formulario: la serie anterior del ejercicio, o casi vacío. */
export function serieInicial(ejercicio: EjercicioSesion): SerieInicial {
  const { previsto, series } = ejercicio;
  const anterior = series.at(-1);
  const porTiempo = anterior ? anterior.duracionSeg !== null : previsto?.duracionSeg != null;
  return {
    medida: porTiempo ? 'tiempo' : 'repeticiones',
    serie: {
      tipo: anterior?.tipo ?? 'normal',
      kg: anterior?.kg ?? null,
      pesoCorporalKg: null,
      repeticiones: anterior?.repeticiones ?? null,
      porLado: anterior?.porLado ?? previsto?.porLado ?? false,
      duracionSeg: anterior?.duracionSeg ?? null,
      distanciaM: anterior?.distanciaM ?? null,
      esfuerzo: anterior?.esfuerzo ?? null,
    },
  };
}

/** Series que cuentan contra las previstas: ni calentamientos ni dropsets. */
export function seriesHechas(ejercicio: EjercicioSesion): number {
  return ejercicio.series.filter((s) => s.tipo === 'normal' || s.tipo === 'superserie').length;
}

export interface ResumenSesion {
  /** De las previstas, cuántas se hicieron. */
  hechas: number;
  /** Las que van más allá de lo previsto, o en ejercicios agregados. */
  extra: number;
  previstas: number;
  /** Previstas sin hacer en los ejercicios que no se omitieron. */
  faltantes: number;
  /** Todas las anotadas, de cualquier tipo. */
  anotadas: number;
}

export function resumirSesion({ ejercicios }: SesionGuardada): ResumenSesion {
  const resumen = { hechas: 0, extra: 0, previstas: 0, faltantes: 0, anotadas: 0 };
  for (const ejercicio of ejercicios) {
    const hechas = seriesHechas(ejercicio);
    const previstas = ejercicio.previsto?.series ?? 0;
    resumen.hechas += Math.min(hechas, previstas);
    resumen.extra += Math.max(0, hechas - previstas);
    resumen.previstas += previstas;
    resumen.faltantes += ejercicio.omitido ? 0 : Math.max(0, previstas - hechas);
    resumen.anotadas += ejercicio.series.length;
  }
  return resumen;
}

export function duracionHasta(inicio: string, ahora: Date): number {
  return Math.max(0, Math.round((ahora.getTime() - Date.parse(inicio)) / 1000));
}
