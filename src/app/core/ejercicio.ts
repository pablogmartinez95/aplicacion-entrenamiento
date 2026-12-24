import { TipoEjercicio } from './serie';

export const TIPOS_EJERCICIO: readonly TipoEjercicio[] = [
  'barra',
  'mancuernas',
  'polea',
  'maquina',
  'corporal',
  'otro',
  'sin-carga',
];

export const GRUPOS_MUSCULARES = [
  'pecho',
  'espalda',
  'hombros',
  'biceps',
  'triceps',
  'antebrazos',
  'abdominales',
  'gluteos',
  'cuadriceps',
  'isquiotibiales',
  'aductores-abductores',
  'gemelos',
  'cardio',
  'otros',
] as const;

export type GrupoMuscular = (typeof GRUPOS_MUSCULARES)[number];

export interface Ejercicio {
  id: string;
  nombre: string;
  tipo: TipoEjercicio;
  /** Grupo muscular principal. */
  grupo: GrupoMuscular;
  /** Creado por el usuario; los del catálogo no se editan. */
  propio: boolean;
}

export type ErrorEjercicio = 'nombre-vacio' | 'nombre-repetido';

/** Forma de un nombre para compararlo: sin tildes, mayúsculas ni espacios sobrantes. */
export function normalizarNombre(nombre: string): string {
  return limpiarNombre(nombre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
}

export function limpiarNombre(nombre: string): string {
  return nombre.trim().replace(/\s+/g, ' ');
}

/** Ejercicios del grupo que contienen todas las palabras buscadas, por orden alfabético. */
export function filtrarEjercicios(
  ejercicios: readonly Ejercicio[],
  texto: string,
  grupo: GrupoMuscular | null,
): Ejercicio[] {
  const palabras = normalizarNombre(texto).split(' ');
  return ejercicios
    .filter((e) => grupo === null || e.grupo === grupo)
    .filter((e) => {
      const nombre = normalizarNombre(e.nombre);
      return palabras.every((palabra) => nombre.includes(palabra));
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

/** `id` es el del ejercicio que se edita, para no compararlo consigo mismo. */
export function validarEjercicio(
  datos: { id?: string; nombre: string },
  existentes: readonly Ejercicio[],
): ErrorEjercicio | null {
  const nombre = normalizarNombre(datos.nombre);
  if (nombre === '') {
    return 'nombre-vacio';
  }
  const repetido = existentes.some(
    (e) => e.id !== datos.id && normalizarNombre(e.nombre) === nombre,
  );
  return repetido ? 'nombre-repetido' : null;
}
