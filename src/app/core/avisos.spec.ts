import { DIAS_PROGRAMADOS, horaValida, proximosEntrenamientos } from './avisos';
import { fechaLocal } from './fecha';
import { ContenidoPlan, contenidoVacio, Rutina } from './plan';

const rutina = (nombre: string, dia: Rutina['dia']): Rutina => ({
  clave: nombre,
  nombre,
  dia,
  ejercicios: [],
});

/** Lunes y jueves; el lunes, dos rutinas. */
const plan: ContenidoPlan = {
  ...contenidoVacio(),
  rutinas: [rutina('Torso', 'lunes'), rutina('Core', 'lunes'), rutina('Pierna', 'jueves')],
};

/** El 5 de enero de 2026 fue lunes. */
const lunes = (hora: number, minuto = 0) => new Date(2026, 0, 5, hora, minuto);

const nada = { hechasHoy: new Set<string>(), enCurso: false };

function previstos(ahora: Date, estado = nada) {
  return proximosEntrenamientos(plan, '18:30', ahora, estado);
}

describe('proximosEntrenamientos', () => {
  it('avisa a la hora elegida cada día con rutina, juntando las del mismo día', () => {
    const lista = previstos(lunes(8));

    expect(lista).toHaveLength((DIAS_PROGRAMADOS / 7) * 2);
    expect(lista[0]).toEqual({ momento: lunes(18, 30), rutinas: ['Torso', 'Core'] });
    expect(lista[1]).toEqual({ momento: new Date(2026, 0, 8, 18, 30), rutinas: ['Pierna'] });
    expect(fechaLocal(lista.at(-1)!.momento)).toBe('2026-01-29');
  });

  it('omite hoy si la hora ya pasó', () => {
    expect(fechaLocal(previstos(lunes(18, 30))[0].momento)).toBe('2026-01-08');
  });

  it('omite hoy las rutinas ya hechas, pero no las de otra semana', () => {
    const lista = previstos(lunes(8), { hechasHoy: new Set(['Torso']), enCurso: false });

    expect(lista[0].rutinas).toEqual(['Core']);
    expect(lista[2].rutinas).toEqual(['Torso', 'Core']);
  });

  it('no avisa hoy con una sesión en curso', () => {
    const lista = previstos(lunes(8), { hechasHoy: new Set(), enCurso: true });

    expect(fechaLocal(lista[0].momento)).toBe('2026-01-08');
  });

  it('sin rutinas no hay avisos', () => {
    expect(proximosEntrenamientos(contenidoVacio(), '18:30', lunes(8), nada)).toEqual([]);
  });

  it('reconoce una hora bien escrita', () => {
    expect(['00:00', '18:30', '23:59'].every(horaValida)).toBe(true);
    expect(['', '24:00', '7:00', '12:60'].some(horaValida)).toBe(false);
  });
});
