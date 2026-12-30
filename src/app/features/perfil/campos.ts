import { ErrorPerfil, NivelFisico, Perfil } from '../../core/perfil';
import { aNumero } from '../compartido/numeros';

/** Lo que hay en los campos, con los números como se escribieron. */
export interface Campos {
  nombre: string;
  apellido: string;
  fechaNacimiento: string;
  altura: string;
  /** Solo se pide en el alta. */
  peso: string;
  objetivo: string;
  nivel: NivelFisico | null;
  experiencia: string;
  dias: string;
  minutos: string;
  equipamiento: string;
  actividades: string;
  lesiones: string;
  condiciones: string;
}

export type CampoTexto = Exclude<keyof Campos, 'nivel'>;

export const PASOS = 4;

/** En qué paso del alta se corrige cada error. */
export const PASO_DE_ERROR: Record<ErrorPerfil, number> = {
  fecha: 0,
  menor: 0,
  altura: 1,
  peso: 1,
  dias: 2,
  minutos: 2,
};

/** Con coma decimal, como se muestra en el resto de la app. */
function aTexto(numero: number | null): string {
  return numero?.toLocaleString('es', { useGrouping: false }) ?? '';
}

/** Vacío es `null`; algo que no se entiende, `NaN`. */
export function numeroOpcional(texto: string): number | null {
  return texto.trim() === '' ? null : aNumero(texto);
}

export function aCampos(perfil: Perfil): Campos {
  const { alturaCm, dias, minutos, ...textos } = perfil;
  return {
    ...textos,
    altura: aTexto(alturaCm),
    peso: '',
    dias: aTexto(dias),
    minutos: aTexto(minutos),
  };
}

export function aPerfil({ altura, peso: _peso, dias, minutos, ...textos }: Campos): Perfil {
  return {
    ...textos,
    alturaCm: numeroOpcional(altura),
    dias: numeroOpcional(dias),
    minutos: numeroOpcional(minutos),
  };
}
