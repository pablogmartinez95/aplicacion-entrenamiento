import { pesoFinal } from './carga';
import { Contexto, seriesComparables } from './comparacion';
import { esEfectiva, Serie, Sesion, TipoEjercicio } from './serie';

export const REPETICIONES_MAXIMAS_1RM = 12;

export type TipoRecord = 'peso' | 'volumen' | '1rm';

export type Marcas = Record<TipoRecord, number | null>;

/** 1RM estimado con la fórmula de Epley. */
export function calcular1RM(kg: number, repeticiones: number): number | null {
  if (repeticiones < 1 || repeticiones > REPETICIONES_MAXIMAS_1RM) {
    return null;
  }
  return repeticiones === 1 ? kg : kg * (1 + repeticiones / 30);
}

/** Suma de peso × repeticiones de las series efectivas; por lado cuentan las dos. */
export function volumenSesion(tipo: TipoEjercicio, series: Serie[]): number | null {
  const volumenes = series.filter(esEfectiva).flatMap((serie) => {
    const kg = pesoFinal(tipo, serie);
    return kg === null || !serie.repeticiones
      ? []
      : [kg * serie.repeticiones * (serie.porLado ? 2 : 1)];
  });
  return volumenes.length > 0 ? volumenes.reduce((total, v) => total + v, 0) : null;
}

/** Mejores marcas entre las sesiones dadas, solo con series comparables. */
export function mejoresMarcas(sesiones: Sesion[], contexto: Contexto): Marcas {
  const tipo = contexto.tipoEjercicio;
  const porSesion = sesiones.map((sesion) => seriesComparables(sesion, contexto));
  // Una serie sin repeticiones logradas no cuenta; las series por tiempo, sí.
  const series = porSesion.flat().filter((serie) => serie.repeticiones !== 0);

  return {
    peso: maximo(series.map((serie) => pesoFinal(tipo, serie))),
    volumen: maximo(porSesion.map((deLaSesion) => volumenSesion(tipo, deLaSesion))),
    '1rm': maximo(
      series.map((serie) => {
        const kg = pesoFinal(tipo, serie);
        return kg === null || serie.repeticiones === null
          ? null
          : calcular1RM(kg, serie.repeticiones);
      }),
    ),
  };
}

/** Qué marcas se superaron. Sin una marca anterior no hay récord que anunciar. */
export function recordsNuevos(anteriores: Marcas, actuales: Marcas): TipoRecord[] {
  return (['peso', 'volumen', '1rm'] as const).filter((tipo) => {
    const antes = anteriores[tipo];
    const ahora = actuales[tipo];
    // El margen evita anunciar diferencias que solo son de redondeo decimal.
    return antes !== null && ahora !== null && ahora - antes > 1e-6;
  });
}

function maximo(valores: (number | null)[]): number | null {
  const conocidos = valores.filter((v) => v !== null);
  return conocidos.length > 0 ? Math.max(...conocidos) : null;
}
