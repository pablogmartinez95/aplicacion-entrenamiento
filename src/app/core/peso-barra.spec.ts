import { leerPesoBarra } from './peso-barra';

describe('leerPesoBarra', () => {
  it('admite punto o coma decimal', () => {
    expect(leerPesoBarra('20')).toBe(20);
    expect(leerPesoBarra(' 7,5 ')).toBe(7.5);
    expect(leerPesoBarra('7.5')).toBe(7.5);
  });

  it('rechaza valores que no son un peso de barra', () => {
    for (const texto of ['', 'abc', '0', '-5', '51']) {
      expect(leerPesoBarra(texto)).toBeNull();
    }
  });
});
