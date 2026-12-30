import {
  buscarReferencia,
  emparejarReferencia,
  Referencia,
  sonComparables,
  ultimoEquipo,
} from './comparacion';
import { ejercicio, serie, sesion } from './datos-de-prueba';

const press = ejercicio();

describe('sonComparables', () => {
  it('exige el mismo ejercicio, equipo y tipo', () => {
    expect(sonComparables(press, ejercicio())).toBe(true);
    expect(sonComparables(press, ejercicio({ ejercicioId: 'remo' }))).toBe(false);
    expect(sonComparables(press, ejercicio({ equipoId: 'polea-2' }))).toBe(false);
    expect(sonComparables(press, ejercicio({ tipoEjercicio: 'maquina' }))).toBe(false);
  });
});

describe('buscarReferencia', () => {
  const conKg = (kg: number) => ejercicio({ series: [serie({ kg })] });
  const anteriores = [
    sesion('2026-12-01', conKg(50)),
    sesion('2026-12-08', conKg(55)),
    { ...sesion('2026-12-10', conKg(70)), rutinaId: 'torso-b' },
  ];
  const kgDe = (referencia: Referencia | null) => referencia?.series.map((s) => s.kg);

  it('toma la última sesión de la misma rutina', () => {
    expect(kgDe(buscarReferencia(anteriores, press, { rutinaId: 'torso-a' }))).toEqual([55]);
  });

  it('da la fecha de esa sesión', () => {
    expect(buscarReferencia(anteriores, press, { rutinaId: 'torso-a' })?.fecha).toBe('2026-12-08');
  });

  it('para un sustituto usa todo su historial', () => {
    const referencia = buscarReferencia(anteriores, press, {
      rutinaId: 'torso-a',
      esSustituto: true,
    });

    expect(kgDe(referencia)).toEqual([70]);
  });

  it('salta las sesiones con solo calentamiento', () => {
    const calentamiento = ejercicio({ series: [serie({ tipo: 'calentamiento', kg: 20 })] });
    const conCalentamiento = [...anteriores, sesion('2026-12-15', calentamiento)];

    expect(kgDe(buscarReferencia(conCalentamiento, press, { rutinaId: 'torso-a' }))).toEqual([55]);
  });

  it('no hay referencia sin antecedentes', () => {
    expect(buscarReferencia([], press, { rutinaId: 'torso-a' })).toBeNull();
  });
});

describe('emparejarReferencia', () => {
  const referencia = [serie({ kg: 50 }), serie({ kg: 55 })];
  const resumir = (series: ReturnType<typeof serie>[]) =>
    emparejarReferencia(series, referencia).map((f) => [
      f.serie?.kg ?? null,
      f.anterior?.kg ?? null,
    ]);

  it('muestra la referencia completa antes de anotar', () => {
    expect(resumir([])).toEqual([
      [null, 50],
      [null, 55],
    ]);
  });

  it('no gasta referencia en el calentamiento', () => {
    expect(resumir([serie({ tipo: 'calentamiento', kg: 20 }), serie({ kg: 60 })])).toEqual([
      [20, null],
      [60, 50],
      [null, 55],
    ]);
  });

  it('deja sin referencia las series de más', () => {
    expect(resumir([serie(), serie(), serie({ kg: 65 })]).at(-1)).toEqual([65, null]);
  });
});

describe('ultimoEquipo', () => {
  const con = (equipoId: string | null) => ejercicio({ equipoId });
  const anteriores = [
    sesion('2026-12-01', con('polea-1')),
    sesion('2026-12-08', con('polea-2')),
    { ...sesion('2026-12-10', con('polea-3')), rutinaId: 'torso-b' },
  ];

  it('toma el de la última vez en la misma rutina', () => {
    expect(ultimoEquipo(anteriores, press, { rutinaId: 'torso-a' })).toBe('polea-2');
  });

  it('sin antecedentes en la rutina, el de cualquier otra', () => {
    expect(ultimoEquipo(anteriores, press, { rutinaId: 'pierna' })).toBe('polea-3');
  });

  it('para un sustituto usa todo su historial', () => {
    const opciones = { rutinaId: 'torso-a', esSustituto: true };

    expect(ultimoEquipo(anteriores, press, opciones)).toBe('polea-3');
  });

  it('queda sin equipo si no hay antecedentes', () => {
    expect(ultimoEquipo([], press, { rutinaId: 'torso-a' })).toBeNull();
  });
});
