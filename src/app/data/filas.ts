import { Rango } from '../core/plan';
import { Progresion } from '../core/sugerencia';
import { Sentencia, ValorSql } from './base-datos';

/** Ayudantes para pasar de las filas de SQLite al dominio y al revés. */

export function aProgresion(tipo: Progresion['tipo'], incrementoKg: number | null): Progresion {
  return tipo === 'semanal' ? { tipo, incrementoKg: incrementoKg! } : { tipo };
}

export function incrementoDe(progresion: Progresion | null): number | null {
  return progresion?.tipo === 'semanal' ? progresion.incrementoKg : null;
}

export function aRango(minimo: number | null, maximo: number | null): Rango | null {
  return minimo === null || maximo === null ? null : [minimo, maximo];
}

/** Anota el peso del día sin tocar el resto del registro. */
export function sentenciaPeso(fecha: string, kg: number): Sentencia {
  return {
    sql: `INSERT INTO registro_diario (fecha, peso_kg) VALUES (?, ?)
          ON CONFLICT(fecha) DO UPDATE SET peso_kg = excluded.peso_kg`,
    valores: [fecha, kg],
  };
}

/** La tabla y las columnas salen del código; solo los valores vienen del usuario. */
export function insertar(tabla: string, fila: Record<string, ValorSql>): Sentencia {
  const columnas = Object.keys(fila);
  return {
    sql: `INSERT INTO ${tabla} (${columnas.join(', ')}) VALUES (${columnas.map(() => '?').join(', ')})`,
    valores: Object.values(fila),
  };
}
