import { estaVacio, registroVacio, validarRegistro } from './registro';

const HOY = '2026-01-10';
const registro = (datos = {}) => ({ ...registroVacio(HOY), ...datos });

describe('registro diario', () => {
  it('está vacío solo si no tiene ningún dato', () => {
    expect(estaVacio(registro())).toBe(true);
    expect(estaVacio(registro({ molestias: '  ' }))).toBe(true);
    expect(estaVacio(registro({ suenoHoras: 0 }))).toBe(false);
    expect(estaVacio(registro({ molestias: 'Hombro' }))).toBe(false);
  });

  it('acepta un registro vacío o con los valores en el límite', () => {
    expect(validarRegistro(registro(), HOY)).toBeNull();
    expect(
      validarRegistro(registro({ pesoKg: 80.5, suenoHoras: 24, energia: 1, estres: 10 }), HOY),
    ).toBeNull();
  });

  it('rechaza fechas futuras o sin indicar', () => {
    expect(validarRegistro(registro({ fecha: '2026-01-11' }), HOY)).toBe('fecha');
    expect(validarRegistro(registro({ fecha: '' }), HOY)).toBe('fecha');
  });

  it('rechaza valores fuera de rango o que no se entienden', () => {
    expect(validarRegistro(registro({ pesoKg: 0 }), HOY)).toBe('peso');
    expect(validarRegistro(registro({ pesoKg: NaN }), HOY)).toBe('peso');
    expect(validarRegistro(registro({ suenoHoras: 25 }), HOY)).toBe('sueno');
    expect(validarRegistro(registro({ suenoHoras: NaN }), HOY)).toBe('sueno');
    expect(validarRegistro(registro({ hambre: 11 }), HOY)).toBe('escala');
  });
});
