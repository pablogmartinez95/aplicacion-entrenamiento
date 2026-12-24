import { leerKg, mostrarCarga, pesoFinal } from './carga';
import { serie } from './datos-de-prueba';

describe('leerKg', () => {
  it('admite punto o coma decimal', () => {
    expect(leerKg('36')).toBe(36);
    expect(leerKg(' 62,5 ')).toBe(62.5);
    expect(leerKg('62.5')).toBe(62.5);
    expect(leerKg('0')).toBe(0);
  });

  it('rechaza lo que no es un peso', () => {
    for (const texto of ['', '  ', 'abc', '-5', 'Infinity']) {
      expect(leerKg(texto)).toBeNull();
    }
  });
});

describe('pesoFinal', () => {
  it('es el total anotado', () => {
    expect(pesoFinal('mancuernas', serie({ kg: 36 }))).toBe(36);
  });

  it('en peso corporal suma el lastre o resta la asistencia', () => {
    expect(pesoFinal('corporal', serie({ kg: -20, pesoCorporalKg: 80 }))).toBe(60);
    expect(pesoFinal('corporal', serie({ kg: 10, pesoCorporalKg: 80 }))).toBe(90);
    expect(pesoFinal('corporal', serie({ kg: null, pesoCorporalKg: 80 }))).toBe(80);
  });

  it('no se conoce sin peso corporal registrado o sin carga', () => {
    expect(pesoFinal('corporal', serie({ kg: 10, pesoCorporalKg: null }))).toBeNull();
    expect(pesoFinal('sin-carga', serie({ kg: 10 }))).toBeNull();
  });
});

describe('mostrarCarga', () => {
  it('muestra el total en kg', () => {
    expect(mostrarCarga('barra', 62.5)).toBe('62,5 kg');
    expect(mostrarCarga('polea', null)).toBe('');
  });

  it('distingue lastre y asistencia', () => {
    expect(mostrarCarga('corporal', 10)).toBe('Corporal +10 kg');
    expect(mostrarCarga('corporal', -20)).toBe('Corporal −20 kg');
    expect(mostrarCarga('corporal', null)).toBe('Corporal');
  });
});
