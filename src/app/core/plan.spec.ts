import { planificado, rutina } from './datos-de-prueba';
import {
  ContenidoPlan,
  contenidoIgual,
  contenidoVacio,
  rutinaEnDescarga,
  rutinasDelDia,
  validarPlan,
  validarPlanificado,
} from './plan';

const plan = (datos: Partial<ContenidoPlan> = {}): ContenidoPlan => ({
  ...contenidoVacio(),
  rutinas: [rutina()],
  ...datos,
});

describe('validarPlan', () => {
  it('acepta un plan completo', () => {
    expect(validarPlan('Torso-pierna', plan(), true)).toBeNull();
  });

  it('permite guardar un plan a medio armar, pero no activarlo', () => {
    const vacio = plan({ rutinas: [] });
    const sinEjercicios = plan({ rutinas: [rutina({ ejercicios: [] })] });

    expect(validarPlan('Nuevo', vacio, false)).toBeNull();
    expect(validarPlan('Nuevo', vacio, true)).toEqual({ tipo: 'sin-rutinas' });
    expect(validarPlan('Nuevo', sinEjercicios, false)).toBeNull();
    expect(validarPlan('Nuevo', sinEjercicios, true)).toEqual({ tipo: 'rutina-vacia', rutina: 0 });
  });

  it('exige nombre del plan y de cada rutina', () => {
    expect(validarPlan('  ', plan(), false)).toEqual({ tipo: 'nombre-vacio' });
    expect(validarPlan('A', plan({ rutinas: [rutina({ nombre: ' ' })] }), false)).toEqual({
      tipo: 'rutina-sin-nombre',
      rutina: 0,
    });
  });

  it('rechaza una descarga fuera del ciclo', () => {
    const ciclo = { semanas: 4, descarga: { semana: 5, reduccionSeries: 0.5, rir: [3, 4] } };

    expect(validarPlan('A', plan({ ciclo: ciclo as ContenidoPlan['ciclo'] }), false)).toEqual({
      tipo: 'ciclo',
    });
  });

  it('pide los kg del aumento semanal', () => {
    const progresion = { tipo: 'semanal', incrementoKg: 0 } as const;

    expect(validarPlan('A', plan({ progresion }), false)).toEqual({ tipo: 'incremento' });
  });
});

describe('validarPlanificado', () => {
  it('exige repeticiones o tiempo, no ambos ni ninguno', () => {
    expect(validarPlanificado(planificado({ repeticiones: null }))).toBe('objetivo');
    expect(validarPlanificado(planificado({ duracionSeg: [30, 60] }))).toBe('objetivo');
    expect(
      validarPlanificado(planificado({ repeticiones: null, duracionSeg: [30, 60] })),
    ).toBeNull();
  });

  it('rechaza rangos al revés y series imposibles', () => {
    expect(validarPlanificado(planificado({ repeticiones: [12, 8] }))).toBe('objetivo');
    expect(validarPlanificado(planificado({ series: 0 }))).toBe('series');
    expect(validarPlanificado(planificado({ series: 2.5 }))).toBe('series');
  });
});

describe('contenidoIgual', () => {
  it('ignora el orden de las propiedades', () => {
    expect(contenidoIgual({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 })).toBe(true);
  });

  it('detecta un cambio en cualquier nivel', () => {
    const otro = plan({ rutinas: [rutina({ ejercicios: [planificado({ series: 4 })] })] });

    expect(contenidoIgual(plan(), plan())).toBe(true);
    expect(contenidoIgual(plan(), otro)).toBe(false);
  });
});

describe('rutinas del día', () => {
  it('devuelve todas las de ese día', () => {
    const contenido = plan({
      rutinas: [rutina(), rutina({ clave: 'b' }), rutina({ clave: 'c', dia: 'martes' })],
    });

    expect(rutinasDelDia(contenido, 'lunes')).toHaveLength(2);
    expect(rutinasDelDia(contenido, 'domingo')).toEqual([]);
  });

  it('en descarga quita series y usa el RIR de la descarga', () => {
    const [ejercicio] = rutinaEnDescarga(rutina(), {
      semana: 5,
      reduccionSeries: 0.45,
      rir: [3, 4],
    }).ejercicios;

    expect(ejercicio.series).toBe(2);
    expect(ejercicio.esfuerzo).toEqual({ escala: 'rir', rango: [3, 4] });
  });
});
