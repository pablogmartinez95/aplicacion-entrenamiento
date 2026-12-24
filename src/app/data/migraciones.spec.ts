import { MIGRACIONES } from './migraciones';

describe('MIGRACIONES', () => {
  it('están numeradas de forma consecutiva desde 1', () => {
    const versiones = MIGRACIONES.map((m) => m.toVersion);

    expect(versiones).toEqual(versiones.map((_, i) => i + 1));
  });

  it('no tienen versiones vacías', () => {
    expect(MIGRACIONES.every((m) => m.statements.length > 0)).toBe(true);
  });
});
