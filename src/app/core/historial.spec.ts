import { ejercicio, serie, sesion } from './datos-de-prueba';
import {
  contextosUsados,
  recordsDeSesion,
  rutinasUsadas,
  SesionAnterior,
  seriesDe,
} from './historial';
import { EjercicioRealizado } from './serie';

function anterior(dia: string, ...ejercicios: EjercicioRealizado[]): SesionAnterior {
  return {
    ...sesion(`2026-12-${dia}`, ...ejercicios),
    id: dia,
    inicio: `2026-12-${dia}T18:00:00.000Z`,
    rutinaNombre: 'Torso',
  };
}

const conKg = (kg: number, equipoId: string | null = null) =>
  ejercicio({ equipoId, series: [serie({ kg })] });

describe('recordsDeSesion', () => {
  it('no anuncia nada la primera vez, aunque la sesión esté en el historial', () => {
    const primera = anterior('01', conKg(60));

    expect(recordsDeSesion(primera, [primera])).toEqual([]);
  });

  it('compara solo con las sesiones que empezaron antes', () => {
    const [primera, segunda, tercera] = [
      anterior('01', conKg(60)),
      anterior('08', conKg(62.5)),
      anterior('15', conKg(70)),
    ];

    const [{ records }] = recordsDeSesion(segunda, [tercera, segunda, primera]);

    expect(records[0]).toEqual({ tipo: 'peso', valor: 62.5, anterior: 60 });
  });

  it('separa los equipos', () => {
    const historial = [anterior('01', conKg(90, 'a'), conKg(40, 'b'))];
    const hoy = anterior('08', conKg(50, 'b'));

    const records = recordsDeSesion(hoy, historial);

    expect(records.map((r) => r.contexto.equipoId)).toEqual(['b']);
  });

  it('cuenta una sola vez un ejercicio repetido y suma su volumen', () => {
    const historial = [anterior('01', conKg(60))];
    const hoy = anterior('08', conKg(60), conKg(60));

    expect(recordsDeSesion(hoy, historial)).toMatchObject([
      { records: [{ tipo: 'volumen', valor: 1200, anterior: 600 }] },
    ]);
  });
});

describe('contextosUsados', () => {
  it('pone primero el más reciente y descarta los que no tienen series', () => {
    const historial = [
      anterior('01', conKg(60, 'a')),
      anterior('08', conKg(60, 'b'), ejercicio({ equipoId: 'c', series: [] })),
      anterior('15', conKg(60, 'a')),
      anterior('22', ejercicio({ ejercicioId: 'remo' })),
    ];

    expect(contextosUsados(historial, 'press-banca').map((c) => c.equipoId)).toEqual(['a', 'b']);
  });
});

describe('seriesDe', () => {
  it('incluye los calentamientos', () => {
    const series = [serie({ tipo: 'calentamiento', kg: 20 }), serie()];

    expect(seriesDe(anterior('01', ejercicio({ series })), ejercicio())).toEqual(series);
  });
});

describe('rutinasUsadas', () => {
  it('toma el nombre más reciente de cada rutina', () => {
    const historial = [
      anterior('01', conKg(60)),
      { ...anterior('08', conKg(60)), rutinaNombre: 'Torso A' },
      { ...anterior('10', conKg(60)), rutinaId: null },
    ];

    expect(rutinasUsadas(historial)).toEqual([{ clave: 'torso-a', nombre: 'Torso A' }]);
  });
});
