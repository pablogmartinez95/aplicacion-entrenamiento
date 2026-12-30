export const NIVELES_FISICOS = ['bajo', 'medio', 'alto'] as const;

export type NivelFisico = (typeof NIVELES_FISICOS)[number];

export const EDAD_MINIMA = 18;
/** Para descartar fechas mal escritas. */
const EDAD_MAXIMA = 120;

/** Lo que el usuario cuenta de sí. Solo la fecha de nacimiento es obligatoria. */
export interface Perfil {
  nombre: string;
  apellido: string;
  /** Fecha en formato ISO. */
  fechaNacimiento: string;
  alturaCm: number | null;
  objetivo: string;
  nivel: NivelFisico | null;
  experiencia: string;
  /** Días por semana disponibles. */
  dias: number | null;
  /** Minutos por sesión disponibles. */
  minutos: number | null;
  equipamiento: string;
  actividades: string;
  /** Datos de salud, como las condiciones médicas. */
  lesiones: string;
  condiciones: string;
}

export type ErrorPerfil = 'fecha' | 'menor' | 'altura' | 'peso' | 'dias' | 'minutos';

export function perfilVacio(): Perfil {
  return {
    nombre: '',
    apellido: '',
    fechaNacimiento: '',
    alturaCm: null,
    objetivo: '',
    nivel: null,
    experiencia: '',
    dias: null,
    minutos: null,
    equipamiento: '',
    actividades: '',
    lesiones: '',
    condiciones: '',
  };
}

/** Años cumplidos. Quien nació un 29 de febrero los cumple el 1 de marzo si no es bisiesto. */
export function edadEn(fechaNacimiento: string, hoy: string): number {
  const anios = Number(hoy.slice(0, 4)) - Number(fechaNacimiento.slice(0, 4));
  return hoy.slice(5) < fechaNacimiento.slice(5) ? anios - 1 : anios;
}

export function esMayorDeEdad(fechaNacimiento: string, hoy: string): boolean {
  return fechaValida(fechaNacimiento, hoy) && edadEn(fechaNacimiento, hoy) >= EDAD_MINIMA;
}

function fechaValida(fecha: string, hoy: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoy) {
    return false;
  }
  // Un día que no existe, como el 30 de febrero, pasa a ser otro.
  const momento = new Date(`${fecha}T00:00:00Z`);
  return (
    !Number.isNaN(momento.getTime()) &&
    momento.toISOString().startsWith(fecha) &&
    edadEn(fecha, hoy) <= EDAD_MAXIMA
  );
}

/**
 * El primer error, en el orden en que se piden los datos. `NaN` es un valor escrito que no se
 * entiende. El peso no es parte del perfil: se pide en el alta y va al registro diario.
 */
export function validarPerfil(
  perfil: Perfil,
  hoy: string,
  pesoKg: number | null = null,
): ErrorPerfil | null {
  const { fechaNacimiento, alturaCm, dias, minutos } = perfil;
  if (!fechaValida(fechaNacimiento, hoy)) {
    return 'fecha';
  }
  if (!esMayorDeEdad(fechaNacimiento, hoy)) {
    return 'menor';
  }
  if (alturaCm !== null && !(alturaCm >= 50 && alturaCm <= 300)) {
    return 'altura';
  }
  if (pesoKg !== null && !(Number.isFinite(pesoKg) && pesoKg > 0)) {
    return 'peso';
  }
  if (dias !== null && !(Number.isInteger(dias) && dias >= 1 && dias <= 7)) {
    return 'dias';
  }
  if (minutos !== null && !(Number.isInteger(minutos) && minutos > 0)) {
    return 'minutos';
  }
  return null;
}
