import { TEXTOS } from '../textos';
import { Serie, TipoEjercicio } from './serie';

/** Interpreta los kg que escribió el usuario; admite coma o punto decimal. */
export function leerKg(texto: string): number | null {
  const limpio = texto.trim().replace(',', '.');
  const kg = Number(limpio);
  return limpio !== '' && Number.isFinite(kg) && kg >= 0 ? kg : null;
}

/** Peso que se movió en la serie, o `null` si no se puede saber. */
export function pesoFinal(tipo: TipoEjercicio, serie: Serie): number | null {
  if (tipo === 'sin-carga') {
    return null;
  }
  if (tipo !== 'corporal') {
    return serie.kg;
  }
  if (serie.pesoCorporalKg === null) {
    return null;
  }
  const total = serie.pesoCorporalKg + (serie.kg ?? 0);
  return total > 0 ? total : null;
}

export function mostrarCarga(tipo: TipoEjercicio, kg: number | null): string {
  if (tipo === 'sin-carga') {
    return '';
  }
  if (tipo === 'corporal') {
    if (!kg) {
      return TEXTOS.carga.corporal;
    }
    return `${TEXTOS.carga.corporal} ${kg > 0 ? '+' : '−'}${enKg(Math.abs(kg))}`;
  }
  return kg === null ? '' : enKg(kg);
}

function enKg(kg: number): string {
  return `${String(kg).replace('.', ',')} kg`;
}
