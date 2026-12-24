import { Ciclo, esDescarga, semanaDelCiclo, seriesEnDescarga } from './ciclo';

describe('semanaDelCiclo', () => {
  // 2026-12-02 es miércoles.
  const activacion = '2026-12-02';

  it('cuenta semanas de lunes a domingo desde la activación', () => {
    expect(semanaDelCiclo(activacion, '2026-12-06', 5)).toBe(1);
    expect(semanaDelCiclo(activacion, '2026-12-07', 5)).toBe(2);
    expect(semanaDelCiclo(activacion, '2026-12-28', 5)).toBe(5);
  });

  it('se repite al terminar', () => {
    expect(semanaDelCiclo(activacion, '2027-01-04', 5)).toBe(1);
  });
});

describe('descarga', () => {
  const ciclo: Ciclo = {
    semanas: 5,
    descarga: { semana: 5, reduccionSeries: 0.45, rir: [3, 4] },
  };

  it('es solo la semana indicada', () => {
    expect(esDescarga(5, ciclo)).toBe(true);
    expect(esDescarga(4, ciclo)).toBe(false);
    expect(esDescarga(5, { semanas: 5, descarga: null })).toBe(false);
  });

  it('redondea las series al entero más cercano, con un mínimo de una', () => {
    expect(seriesEnDescarga(3, 0.45)).toBe(2);
    expect(seriesEnDescarga(4, 0.45)).toBe(2);
    expect(seriesEnDescarga(1, 0.9)).toBe(1);
  });
});
