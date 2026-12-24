import { EjercicioRealizado, Serie, Sesion } from './serie';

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
