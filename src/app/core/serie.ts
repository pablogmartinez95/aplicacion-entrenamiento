export type TipoEjercicio =
  'barra' | 'mancuernas' | 'polea' | 'maquina' | 'corporal' | 'otro' | 'sin-carga';

export type TipoSerie = 'calentamiento' | 'normal' | 'dropset' | 'superserie';

export type Esfuerzo = { rir: number | 'mas-de-2' } | { rpe: number };

export interface Serie {
  tipo: TipoSerie;
  /** Total en kg. En `corporal` es el lastre (positivo) o la asistencia (negativo). */
  kg: number | null;
  /** Peso corporal usado al registrar la serie; solo importa en `corporal`. */
  pesoCorporalKg: number | null;
  repeticiones: number | null;
  porLado: boolean;
  duracionSeg: number | null;
  distanciaM?: number | null;
  esfuerzo: Esfuerzo | null;
  nota?: string;
  /** El descanso que siguió a la serie; sin dato si no se llegó a medir. */
  descansoSeg?: number | null;
}

export interface EjercicioRealizado {
  ejercicioId: string;
  equipoId: string | null;
  tipoEjercicio: TipoEjercicio;
  series: Serie[];
}

export interface Sesion {
  rutinaId: string | null;
  /** Fecha en formato ISO. */
  fecha: string;
  ejercicios: EjercicioRealizado[];
}

/** Las series de calentamiento no cuentan para comparar, ni para récords o sugerencias. */
export function esEfectiva(serie: Serie): boolean {
  return serie.tipo !== 'calentamiento';
}
