import { normalizarNombre } from '../core/ejercicio';
import { CATALOGO } from './catalogo';

function repetidos(valores: string[]): string[] {
  return valores.filter((valor, i) => valores.indexOf(valor) !== i);
}

describe('CATALOGO', () => {
  it('no repite ids', () => {
    expect(repetidos(CATALOGO.map((e) => e.id))).toEqual([]);
  });

  it('no repite nombres', () => {
    expect(repetidos(CATALOGO.map((e) => normalizarNombre(e.nombre)))).toEqual([]);
  });

  it('usa ids legibles', () => {
    expect(CATALOGO.filter((e) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id))).toEqual([]);
  });
});
