import {
  inicioPeriodo,
  marcasDeEje,
  marcasPorSesion,
  promediosSemanales,
  tramosSeguidos,
} from './progreso';
import { SesionAnterior } from './historial';

describe('promediosSemanales', () => {
  it('promedia de lunes a domingo, también en el cambio de año', () => {
    const promedios = promediosSemanales([
      { fecha: '2027-01-03', kg: 82 },
      { fecha: '2026-12-28', kg: 80 },
      { fecha: '2027-01-04', kg: 79 },
    ]);

    expect(promedios.map((p) => [p.lunes, p.kg])).toEqual([
      ['2026-12-28', 81],
      ['2027-01-04', 79],
    ]);
  });

  it('no inventa las semanas sin datos y corta ahí la línea', () => {
    const promedios = promediosSemanales([
      { fecha: '2026-01-05', kg: 80 },
      { fecha: '2026-01-12', kg: 81 },
      { fecha: '2026-01-26', kg: 82 },
    ]);

    expect(promedios).toHaveLength(3);
    expect(tramosSeguidos(promedios).map((t) => t.length)).toEqual([2, 1]);
  });
});

describe('inicioPeriodo', () => {
  it('empieza en el lunes de la semana', () => {
    expect(inicioPeriodo('2026-12-29', 3)).toBe('2026-09-28');
    expect(inicioPeriodo('2026-12-29', 12)).toBe('2025-12-29');
  });
});

describe('marcasPorSesion', () => {
  const contexto = { ejercicioId: 'press', equipoId: null, tipoEjercicio: 'barra' as const };
  const sesion = (fecha: string, kg: number): SesionAnterior => ({
    id: fecha,
    fecha,
    inicio: `${fecha}T10:00:00Z`,
    rutinaId: 'a',
    rutinaNombre: 'A',
    ejercicios: [
      {
        ...contexto,
        series: [
          {
            tipo: 'normal',
            kg,
            pesoCorporalKg: null,
            repeticiones: 5,
            porLado: false,
            duracionSeg: null,
            esfuerzo: null,
          },
        ],
      },
    ],
  });

  it('da la marca de cada sesión en orden de fecha', () => {
    const sesiones = [sesion('2026-01-12', 62.5), sesion('2026-01-05', 60)];

    expect(marcasPorSesion(sesiones, contexto, 'peso')).toEqual([
      { fecha: '2026-01-05', kg: 60 },
      { fecha: '2026-01-12', kg: 62.5 },
    ]);
    expect(marcasPorSesion(sesiones, contexto, 'volumen').map((m) => m.kg)).toEqual([300, 312.5]);
  });
});

describe('marcasDeEje', () => {
  it('usa pasos redondos que abarcan los datos', () => {
    expect(marcasDeEje([79.3, 81.9])).toEqual([79, 80, 81, 82]);
    expect(marcasDeEje([1200, 2600])).toEqual([1000, 1500, 2000, 2500, 3000]);
  });

  it('abre un rango con un solo valor o con valores iguales', () => {
    expect(marcasDeEje([80])).toEqual([79, 80, 81]);
    expect(marcasDeEje([80, 80])).toEqual([79, 80, 81]);
  });
});
