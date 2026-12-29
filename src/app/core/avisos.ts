import { diaDeLaSemana, fechaLocal } from './fecha';
import { ContenidoPlan, rutinasDelDia } from './plan';

export interface AjustesAvisos {
  descanso: boolean;
  entrenamiento: boolean;
  /** Hora del aviso de entrenamiento, como `HH:MM`. */
  hora: string;
}

export const HORA_POR_DEFECTO = '18:00';
/** Los avisos se programan por adelantado; al abrir la app se renuevan. */
export const DIAS_PROGRAMADOS = 28;

export function horaValida(hora: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);
}

export interface EntrenamientoPrevisto {
  /** Cuándo avisar, en la hora del teléfono. */
  momento: Date;
  rutinas: string[];
}

/** Los avisos de los próximos días con rutina, empezando por hoy. */
export function proximosEntrenamientos(
  contenido: ContenidoPlan,
  hora: string,
  ahora: Date,
  { hechasHoy, enCurso }: { hechasHoy: ReadonlySet<string>; enCurso: boolean },
): EntrenamientoPrevisto[] {
  const [horas, minutos] = hora.split(':').map(Number);
  const previstos: EntrenamientoPrevisto[] = [];
  for (let dias = 0; dias < DIAS_PROGRAMADOS; dias++) {
    // Con fecha y hora locales, un cambio de horario no corre el aviso.
    const momento = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate() + dias,
      horas,
      minutos,
    );
    const esHoy = dias === 0;
    if (esHoy && (enCurso || momento <= ahora)) {
      continue;
    }
    const rutinas = rutinasDelDia(contenido, diaDeLaSemana(fechaLocal(momento))).filter(
      (rutina) => !(esHoy && hechasHoy.has(rutina.clave)),
    );
    if (rutinas.length > 0) {
      previstos.push({ momento, rutinas: rutinas.map((r) => r.nombre) });
    }
  }
  return previstos;
}
