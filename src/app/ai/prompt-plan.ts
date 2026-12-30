import { Ejercicio, filtrarEjercicios, GRUPOS_MUSCULARES } from '../core/ejercicio';
import { DIAS } from '../core/fecha';
import { edadEn, Perfil } from '../core/perfil';
import { SEMANAS_MAXIMAS, SERIES_MAXIMAS } from '../core/plan';
import {
  FORMATO_PLAN,
  LARGO_NOMBRE_PLAN,
  LARGO_NOMBRE_RUTINA,
  VERSION_FORMATO,
} from './plan-importado';

/** Lo que se cuenta del usuario para pedir el plan, sin su nombre. Cambiarlo no toca el perfil. */
export interface DatosPrompt {
  edad: string;
  /** Altura, peso, lesiones y condiciones son datos de salud. */
  altura: string;
  peso: string;
  objetivo: string;
  nivel: string;
  experiencia: string;
  dias: string;
  minutos: string;
  equipamiento: string;
  actividades: string;
  lesiones: string;
  condiciones: string;
}

const ETIQUETAS: Record<keyof DatosPrompt, string> = {
  edad: 'Edad',
  altura: 'Altura (cm)',
  peso: 'Peso corporal (kg)',
  objetivo: 'Objetivo',
  nivel: 'Nivel de estado físico',
  experiencia: 'Experiencia',
  dias: 'Días por semana',
  minutos: 'Minutos por sesión',
  equipamiento: 'Equipamiento',
  actividades: 'Otras actividades físicas',
  lesiones: 'Lesiones, molestias u otras notas',
  condiciones: 'Condiciones médicas',
};

/** Deja en blanco lo que no está en el perfil. El nombre y el apellido no se envían. */
export function datosDePerfil(
  perfil: Perfil | null,
  pesoKg: number | null,
  hoy: string,
): DatosPrompt {
  const numero = (n: number | null | undefined) =>
    n?.toLocaleString('es', { useGrouping: false }) ?? '';
  return {
    edad: perfil ? String(edadEn(perfil.fechaNacimiento, hoy)) : '',
    altura: numero(perfil?.alturaCm),
    peso: numero(pesoKg),
    objetivo: perfil?.objetivo ?? '',
    nivel: perfil?.nivel ?? '',
    experiencia: perfil?.experiencia ?? '',
    dias: numero(perfil?.dias),
    minutos: numero(perfil?.minutos),
    equipamiento: perfil?.equipamiento ?? '',
    actividades: perfil?.actividades ?? '',
    lesiones: perfil?.lesiones ?? '',
    condiciones: perfil?.condiciones ?? '',
  };
}

const EJEMPLO = {
  formato: FORMATO_PLAN,
  version: VERSION_FORMATO,
  nombre: 'Torso-pierna',
  progresion: { tipo: 'repeticiones-rir' },
  ciclo: { semanas: 5, descarga: { semana: 5, reduccionSeries: 0.45, rir: [3, 4] } },
  rutinas: [
    {
      nombre: 'Torso A',
      dia: 'lunes',
      ejercicios: [
        {
          ejercicioId: 'press-banca-barra',
          nombre: 'Press banca con barra',
          series: 3,
          repeticiones: [5, 8],
          rir: [2, 2],
          descansoSeg: [150, 180],
        },
        {
          ejercicioId: 'sentadilla-bulgara',
          nombre: 'Sentadilla búlgara',
          series: 3,
          repeticiones: [8, 10],
          porLado: true,
          rpe: [7, 8],
          progresion: { tipo: 'semanal', incrementoKg: 2.5 },
        },
        { ejercicioId: 'plancha', nombre: 'Plancha', series: 3, duracionSeg: [30, 60] },
      ],
    },
  ],
};

function listaDeEjercicios(ejercicios: readonly Ejercicio[]): string {
  return GRUPOS_MUSCULARES.map((grupo) => {
    const delGrupo = filtrarEjercicios(ejercicios, '', grupo);
    return delGrupo.length === 0
      ? ''
      : `${grupo}:\n${delGrupo.map((e) => `- ${e.id} | ${e.nombre} | ${e.tipo}`).join('\n')}`;
  })
    .filter((bloque) => bloque !== '')
    .join('\n\n');
}

/** El texto que el usuario lleva a su chat; `ejercicios` son los que puede elegir. */
export function crearPrompt(datos: DatosPrompt, ejercicios: readonly Ejercicio[]): string {
  const sobreMi = (Object.keys(ETIQUETAS) as (keyof DatosPrompt)[])
    .filter((campo) => datos[campo].trim() !== '')
    .map((campo) => `- ${ETIQUETAS[campo]}: ${datos[campo].trim()}`)
    .join('\n');

  return `Quiero que armes mi plan de entrenamiento de fuerza para importarlo en la app OpenFit.
${sobreMi ? `\nSobre mí:\n${sobreMi}\n` : ''}
Si te falta un dato importante, pregúntame antes de armar el plan.

Cuando lo entregues, incluye un único bloque de código JSON con este formato (los valores son solo un ejemplo):

\`\`\`json
${JSON.stringify(EJEMPLO, null, 2)}
\`\`\`

Reglas del formato:
- "formato" y "version" van tal cual.
- "nombre" del plan: hasta ${LARGO_NOMBRE_PLAN} caracteres. De cada rutina: hasta ${LARGO_NOMBRE_RUTINA}.
- "dia": uno de ${DIAS.join(', ')}. Puede haber varias rutinas el mismo día.
- "series": entero de 1 a ${SERIES_MAXIMAS}.
- Los rangos se escriben [mínimo, máximo].
- Cada ejercicio lleva "repeticiones" o "duracionSeg" (segundos), nunca los dos; enteros de 1 a 3600.
- "porLado": true si las repeticiones o el tiempo son por cada lado.
- El esfuerzo es opcional: "rir" (0 a 10) o "rpe" (1 a 10), nunca los dos.
- "descansoSeg" es opcional: enteros en segundos.
- "progresion" es opcional en el plan y en cada ejercicio. "tipo": ninguna, repeticiones-rir, repeticiones o semanal; "semanal" lleva además "incrementoKg".
- "ciclo" es opcional: "semanas" de 1 a ${SEMANAS_MAXIMAS}. "descarga" es opcional y "reduccionSeries" es la fracción de series que se quitan (0.45 es un 45 %).
- No agregues comentarios ni comas sobrantes dentro del JSON.

Ejercicios disponibles (id | nombre | tipo). Usa estos ids y nombres siempre que puedas. Si necesitas un ejercicio que no está, pon solo "nombre", sin "ejercicioId".

${listaDeEjercicios(ejercicios)}
`;
}
