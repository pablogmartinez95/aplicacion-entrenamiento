export interface Ciclo {
  semanas: number;
  descarga: {
    semana: number;
    /** Fracción de series que se quitan, por ejemplo 0.45. */
    reduccionSeries: number;
    rir: [number, number];
  } | null;
}

/** Semana del ciclo (desde 1) para una fecha ISO. Las semanas van de lunes a domingo. */
export function semanaDelCiclo(activacion: string, fecha: string, semanas: number): number {
  const pasadas = numeroDeSemana(fecha) - numeroDeSemana(activacion);
  return (((pasadas % semanas) + semanas) % semanas) + 1;
}

export function esDescarga(semana: number, ciclo: Ciclo): boolean {
  return ciclo.descarga?.semana === semana;
}

/** Redondea al entero más cercano, con un mínimo de una serie. */
export function seriesEnDescarga(series: number, reduccionSeries: number): number {
  // El margen evita que un x,5 exacto baje por el error de los decimales.
  return Math.max(1, Math.round(series * (1 - reduccionSeries) + 1e-9));
}

/** Número correlativo de la semana, de lunes a domingo. */
export function numeroDeSemana(fecha: string): number {
  const dias = Date.parse(`${fecha.slice(0, 10)}T00:00:00Z`) / 86_400_000;
  // El 1970-01-01 fue jueves: sumar 3 hace que cada semana empiece en lunes.
  return Math.floor((dias + 3) / 7);
}
