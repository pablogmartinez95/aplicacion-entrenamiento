import { planificado, serie } from './datos-de-prueba';
import { Serie } from './serie';
import {
  DatosSugerencia,
  elegirProgresion,
  kgSugeridos,
  objetivoDe,
  rirDe,
  sugerirCarga,
} from './sugerencia';

const series = (repeticiones: number, ...rir: number[]) =>
  rir.map((r) => serie({ repeticiones, esfuerzo: { rir: r } }));

// 2026-12-15 y 2026-12-20 son de la misma semana; el 2026-12-22 es de la siguiente.
function sugerir(
  deLaReferencia: Serie[],
  datos: Partial<DatosSugerencia> = {},
): ReturnType<typeof sugerirCarga> {
  return sugerirCarga({
    tipoEjercicio: 'barra',
    progresion: { tipo: 'repeticiones-rir' },
    objetivo: { series: 3, repeticiones: [8, 12], rir: [1, 2] },
    referencia: { fecha: '2026-12-15', series: deLaReferencia },
    fecha: '2026-12-22',
    enDescarga: false,
    ...datos,
  });
}

describe('sugerirCarga por repeticiones y RIR', () => {
  it('sugiere subir con 3 × 12, RIR 2/2/1 y objetivo 8–12 con RIR 1–2', () => {
    expect(sugerir(series(12, 2, 2, 1))).toEqual({ incrementoKg: 2.5 });
  });

  it('no sugiere con 3 × 10, RIR 2/1/0 y objetivo 6–10 con RIR 2', () => {
    const objetivo: DatosSugerencia['objetivo'] = { series: 3, repeticiones: [6, 10], rir: [2, 2] };

    expect(sugerir(series(10, 2, 1, 0), { objetivo })).toBeNull();
  });

  it('exige todas las series previstas', () => {
    expect(sugerir(series(12, 2))).toBeNull();
    expect(sugerir(series(12, 2, 2))).toBeNull();
  });

  it('no cuenta los dropsets ni el calentamiento', () => {
    const dropset = serie({ tipo: 'dropset', repeticiones: 6, esfuerzo: { rir: 0 } });
    const calentamiento = serie({ tipo: 'calentamiento' });

    expect(sugerir([calentamiento, ...series(12, 2, 2, 2), dropset])).not.toBeNull();
    expect(sugerir([calentamiento, ...series(12, 2, 2), dropset])).toBeNull();
  });

  it('necesita el esfuerzo anotado', () => {
    const sinEsfuerzo = [1, 2, 3].map(() => serie({ repeticiones: 12 }));

    expect(sugerir(sinEsfuerzo)).toBeNull();
  });

  it('fuera de la barra avisa sin proponer cantidad', () => {
    expect(sugerir(series(12, 2, 2, 2), { tipoEjercicio: 'polea' })).toEqual({
      incrementoKg: null,
    });
  });
});

describe('sugerirCarga por repeticiones', () => {
  it('no mira el esfuerzo', () => {
    const sinEsfuerzo = [1, 2, 3].map(() => serie({ repeticiones: 12 }));

    expect(sugerir(sinEsfuerzo, { progresion: { tipo: 'repeticiones' } })).toEqual({
      incrementoKg: 2.5,
    });
  });
});

describe('sugerirCarga semanal', () => {
  const progresion = { tipo: 'semanal', incrementoKg: 5 } as const;

  it('propone los kg definidos aunque falten series y repeticiones', () => {
    expect(sugerir(series(4, 0), { progresion })).toEqual({ incrementoKg: 5 });
  });

  it('no repite el aumento dentro de la misma semana', () => {
    expect(sugerir(series(12, 2), { progresion, fecha: '2026-12-20' })).toBeNull();
  });
});

describe('sugerirCarga en cualquier progresión', () => {
  const progresiones: DatosSugerencia['progresion'][] = [
    { tipo: 'repeticiones-rir' },
    { tipo: 'repeticiones' },
    { tipo: 'semanal', incrementoKg: 5 },
  ];

  it('no sugiere en descarga, sin carga ni sin referencia', () => {
    for (const progresion of progresiones) {
      const completas = series(12, 2, 2, 2);

      expect(sugerir(completas, { progresion, enDescarga: true })).toBeNull();
      expect(sugerir(completas, { progresion, tipoEjercicio: 'sin-carga' })).toBeNull();
      expect(sugerir(completas, { progresion, referencia: null })).toBeNull();
      expect(sugerir([], { progresion })).toBeNull();
    }
  });

  it('no sugiere si no se eligió progresión', () => {
    expect(sugerir(series(12, 2, 2, 2), { progresion: { tipo: 'ninguna' } })).toBeNull();
  });
});

describe('elegirProgresion', () => {
  const delPlan = { tipo: 'repeticiones' } as const;

  it('da prioridad a la del ejercicio, aunque sea "ninguna"', () => {
    expect(elegirProgresion(delPlan, { tipo: 'ninguna' })).toEqual({ tipo: 'ninguna' });
    expect(elegirProgresion(delPlan, null)).toEqual(delPlan);
    expect(elegirProgresion(null, null)).toEqual({ tipo: 'ninguna' });
  });
});

describe('rirDe', () => {
  it('convierte el RPE y el "más de 2"', () => {
    expect(rirDe({ rpe: 8 })).toBe(2);
    expect(rirDe({ rir: 'mas-de-2' })).toBe(3);
  });
});

describe('objetivoDe', () => {
  it('toma las series, las repeticiones y el RIR de lo planificado', () => {
    const previsto = planificado({
      series: 4,
      repeticiones: [6, 10],
      esfuerzo: { escala: 'rir', rango: [1, 2] },
    });

    expect(objetivoDe(previsto)).toEqual({ series: 4, repeticiones: [6, 10], rir: [1, 2] });
  });

  it('pasa el RPE a RIR', () => {
    const previsto = planificado({ esfuerzo: { escala: 'rpe', rango: [7, 9] } });

    expect(objetivoDe(previsto).rir).toEqual([1, 3]);
    expect(objetivoDe(planificado({ esfuerzo: null })).rir).toBeNull();
  });
});

describe('kgSugeridos', () => {
  const sugerencia = { incrementoKg: 2.5 };

  it('suma el aumento a la serie de la última vez', () => {
    expect(kgSugeridos('barra', sugerencia, serie({ kg: 60 }))).toBe(62.5);
    expect(kgSugeridos('barra', { incrementoKg: 0.1 }, serie({ kg: 0.2 }))).toBe(0.3);
  });

  it('en peso corporal suma lastre o quita asistencia', () => {
    expect(kgSugeridos('corporal', sugerencia, serie({ kg: null }))).toBe(2.5);
    expect(kgSugeridos('corporal', sugerencia, serie({ kg: -20 }))).toBe(-17.5);
  });

  it('no propone sin cantidad, sin referencia ni sobre calentamientos o dropsets', () => {
    expect(kgSugeridos('polea', { incrementoKg: null }, serie({ kg: 30 }))).toBeNull();
    expect(kgSugeridos('barra', null, serie({ kg: 60 }))).toBeNull();
    expect(kgSugeridos('barra', sugerencia, null)).toBeNull();
    expect(kgSugeridos('barra', sugerencia, serie({ tipo: 'calentamiento' }))).toBeNull();
    expect(kgSugeridos('barra', sugerencia, serie({ tipo: 'dropset' }))).toBeNull();
  });
});
