import { EjercicioPlanificado, Rutina } from './plan';
import { EjercicioRealizado, Serie, Sesion } from './serie';

export function planificado(datos: Partial<EjercicioPlanificado> = {}): EjercicioPlanificado {
  return {
    ejercicioId: 'press-banca-barra',
    series: 3,
    repeticiones: [8, 12],
    duracionSeg: null,
    porLado: false,
    esfuerzo: null,
    descansoSeg: null,
    progresion: null,
    ...datos,
  };
}

export function rutina(datos: Partial<Rutina> = {}): Rutina {
  return {
    clave: 'a',
    nombre: 'Torso',
    dia: 'lunes',
    ejercicios: [planificado()],
    ...datos,
  };
}

export function serie(datos: Partial<Serie> = {}): Serie {
  return {
    tipo: 'normal',
    kg: 60,
    pesoCorporalKg: null,
    repeticiones: 10,
    porLado: false,
    duracionSeg: null,
    esfuerzo: null,
    ...datos,
  };
}

export function ejercicio(datos: Partial<EjercicioRealizado> = {}): EjercicioRealizado {
  return {
    ejercicioId: 'press-banca',
    equipoId: null,
    tipoEjercicio: 'barra',
    series: [serie()],
    ...datos,
  };
}

export function sesion(fecha: string, ...ejercicios: EjercicioRealizado[]): Sesion {
  return { rutinaId: 'torso-a', fecha, ejercicios };
}
