/** Cómo estuvo el usuario un día. Todo es opcional. */
export interface RegistroDiario {
  /** Fecha en formato ISO. */
  fecha: string;
  pesoKg: number | null;
  suenoHoras: number | null;
  /** Calidad de sueño, energía, hambre y estrés van de 1 a 10. */
  suenoCalidad: number | null;
  energia: number | null;
  hambre: number | null;
  estres: number | null;
  molestias: string;
}

export const NIVELES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export type ErrorRegistro = 'fecha' | 'peso' | 'sueno' | 'escala';

export function registroVacio(fecha: string): RegistroDiario {
  return {
    fecha,
    pesoKg: null,
    suenoHoras: null,
    suenoCalidad: null,
    energia: null,
    hambre: null,
    estres: null,
    molestias: '',
  };
}

export function estaVacio({ fecha: _fecha, molestias, ...numeros }: RegistroDiario): boolean {
  return molestias.trim() === '' && Object.values(numeros).every((v) => v === null);
}

/** `NaN` es un valor escrito que no se entiende. */
export function validarRegistro(registro: RegistroDiario, hoy: string): ErrorRegistro | null {
  const { fecha, pesoKg, suenoHoras, suenoCalidad, energia, hambre, estres } = registro;
  if (!fecha || fecha > hoy) {
    return 'fecha';
  }
  if (pesoKg !== null && !(Number.isFinite(pesoKg) && pesoKg > 0)) {
    return 'peso';
  }
  if (suenoHoras !== null && !(suenoHoras >= 0 && suenoHoras <= 24)) {
    return 'sueno';
  }
  const fuera = [suenoCalidad, energia, hambre, estres].some(
    (v) => v !== null && !NIVELES.includes(v),
  );
  return fuera ? 'escala' : null;
}
