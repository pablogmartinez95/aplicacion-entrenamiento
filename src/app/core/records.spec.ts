import { ejercicio, serie, sesion } from './datos-de-prueba';
import { calcular1RM, mejoresMarcas, recordsNuevos, volumenSesion } from './records';

describe('calcular1RM', () => {
  it('usa Epley hasta 12 repeticiones', () => {
    expect(calcular1RM(60, 1)).toBe(60);
    expect(calcular1RM(60, 10)).toBe(80);
    expect(calcular1RM(60, 12)).toBe(84);
    expect(calcular1RM(60, 13)).toBeNull();
    expect(calcular1RM(60, 0)).toBeNull();
  });
});

describe('volumenSesion', () => {
  it('suma las series efectivas y cuenta los dos lados', () => {
    const series = [
      serie({ tipo: 'calentamiento', kg: 20 }),
      serie({ kg: 60, repeticiones: 10 }),
      serie({ kg: 20, repeticiones: 8, porLado: true }),
    ];

    expect(volumenSesion('mancuernas', series)).toBe(920);
  });

  it('no se conoce si ninguna serie tiene peso y repeticiones', () => {
    expect(volumenSesion('corporal', [serie({ pesoCorporalKg: null })])).toBeNull();
  });
});

describe('mejoresMarcas', () => {
  const press = ejercicio();

  it('toma el volumen de la mejor sesión', () => {
    const sesiones = [
      sesion('2026-12-01', ejercicio({ series: [serie(), serie()] })),
      sesion('2026-12-08', ejercicio({ series: [serie({ kg: 70, repeticiones: 5 })] })),
    ];

    expect(mejoresMarcas(sesiones, press)).toEqual({
      peso: 70,
      volumen: 1200,
      '1rm': 81.66666666666667,
    });
  });

  it('no comparte récords entre dos máquinas', () => {
    const maquina = (equipoId: string, kg: number) =>
      ejercicio({ equipoId, tipoEjercicio: 'maquina', series: [serie({ kg })] });
    const sesiones = [sesion('2026-12-01', maquina('a', 40), maquina('b', 90))];

    expect(mejoresMarcas(sesiones, maquina('a', 0)).peso).toBe(40);
  });

  it('en asistido gana el peso final más alto', () => {
    const dominadas = (kg: number) =>
      ejercicio({ tipoEjercicio: 'corporal', series: [serie({ kg, pesoCorporalKg: 80 })] });
    const antes = mejoresMarcas([sesion('2026-12-01', dominadas(-25))], dominadas(0));
    const ahora = mejoresMarcas([sesion('2026-12-08', dominadas(-20))], dominadas(0));

    expect(ahora.peso).toBe(60);
    expect(recordsNuevos(antes, ahora)).toEqual(['peso', 'volumen', '1rm']);
  });

  it('ignora las series sin repeticiones logradas', () => {
    const fallida = ejercicio({ series: [serie({ kg: 100, repeticiones: 0 })] });

    expect(mejoresMarcas([sesion('2026-12-01', fallida)], press).peso).toBeNull();
  });
});

describe('recordsNuevos', () => {
  const marcas = { peso: 60, volumen: 600, '1rm': 80 };

  it('solo anuncia las marcas superadas', () => {
    expect(recordsNuevos(marcas, { ...marcas, volumen: 700 })).toEqual(['volumen']);
    expect(recordsNuevos(marcas, marcas)).toEqual([]);
  });

  it('no anuncia nada la primera vez', () => {
    expect(recordsNuevos({ peso: null, volumen: null, '1rm': null }, marcas)).toEqual([]);
  });
});
