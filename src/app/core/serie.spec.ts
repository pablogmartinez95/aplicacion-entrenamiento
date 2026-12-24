import { serie } from './datos-de-prueba';
import { esEfectiva } from './serie';

describe('esEfectiva', () => {
  it('excluye solo las series de calentamiento', () => {
    expect(esEfectiva(serie({ tipo: 'calentamiento' }))).toBe(false);
    for (const tipo of ['normal', 'dropset', 'superserie'] as const) {
      expect(esEfectiva(serie({ tipo }))).toBe(true);
    }
  });
});
