import { diaDeLaSemana, fechaLocal } from './fecha';

describe('fecha', () => {
  it('usa la fecha del teléfono también cerca de medianoche', () => {
    expect(fechaLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(fechaLocal(new Date(2026, 0, 6, 0, 1))).toBe('2026-01-06');
  });

  it('dice el día de la semana', () => {
    expect(diaDeLaSemana('2026-12-21')).toBe('lunes');
    expect(diaDeLaSemana('2026-12-27')).toBe('domingo');
  });
});
