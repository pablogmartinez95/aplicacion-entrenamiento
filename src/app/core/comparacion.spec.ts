import { buscarReferencia, sonComparables } from './comparacion';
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
  const kgDe = (series: { kg: number | null }[]) => series.map((s) => s.kg);

  it('toma la última sesión de la misma rutina', () => {
    expect(kgDe(buscarReferencia(anteriores, press, { rutinaId: 'torso-a' }))).toEqual([55]);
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

  it('queda vacía sin antecedentes', () => {
    expect(buscarReferencia([], press, { rutinaId: 'torso-a' })).toEqual([]);
  });
});
