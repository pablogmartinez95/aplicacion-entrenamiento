import { reloj, segundosDescansados, segundosEnPantalla } from './descanso';

describe('segundosEnPantalla', () => {
  it('cuenta hacia atrás sin bajar de cero', () => {
    expect(segundosEnPantalla(0, 120, 30_500)).toBe(90);
    expect(segundosEnPantalla(0, 120, 150_000)).toBe(0);
  });

  it('sin objetivo, cuenta hacia arriba', () => {
    expect(segundosEnPantalla(0, null, 45_000)).toBe(45);
  });
});

describe('segundosDescansados', () => {
  it('no anota más que el objetivo', () => {
    expect(segundosDescansados(0, 120, 45_000)).toBe(45);
    expect(segundosDescansados(0, 120, 900_000)).toBe(120);
    expect(segundosDescansados(0, null, 900_000)).toBe(900);
  });
});

describe('reloj', () => {
  it('separa horas, minutos y segundos', () => {
    expect(reloj(5)).toBe('0:05');
    expect(reloj(125)).toBe('2:05');
    expect(reloj(3909)).toBe('1:05:09');
  });
});
