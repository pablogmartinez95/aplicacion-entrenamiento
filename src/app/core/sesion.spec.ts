import { planificado, rutina, serie } from './datos-de-prueba';
import { planEnFecha } from './plan';
import {
  duracionHasta,
  EjercicioSesion,
  ejercicioNuevo,
  prepararSesion,
  resumirSesion,
  serieInicial,
  sustituir,
  validarSerie,
} from './sesion';

function preparar(datos = rutina()) {
  return prepararSesion({
    planId: 'p',
    progresion: { tipo: 'repeticiones' },
    rutina: datos,
    semana: 1,
    descarga: false,
    fecha: '2026-01-05',
    inicio: '2026-01-05T18:00:00.000Z',
    pesoCorporalKg: null,
    tipoDe: () => 'barra',
  });
}

function conSeries(...series: ReturnType<typeof serie>[]): EjercicioSesion {
  return {
    ...ejercicioNuevo('press-banca-barra', 'barra'),
    series: series.map((s, i) => ({ ...s, id: String(i) })),
  };
}

describe('prepararSesion', () => {
  it('copia lo planificado y resuelve la progresión', () => {
    const [ejercicio] = preparar().ejercicios;

    expect(ejercicio.previsto).toEqual(planificado({ progresion: { tipo: 'repeticiones' } }));
    expect(ejercicio.series).toEqual([]);
    expect(ejercicio.sustituyeA).toBeNull();
  });

  it('copia las series y el RIR de la semana de descarga', () => {
    const contenido = {
      progresion: { tipo: 'ninguna' as const },
      ciclo: {
        semanas: 1,
        descarga: { semana: 1, reduccionSeries: 0.5, rir: [3, 4] as [number, number] },
      },
      rutinas: [rutina({ ejercicios: [planificado({ series: 4 })] })],
    };
    const { rutinas, descarga } = planEnFecha(contenido, '2026-01-05', '2026-01-05');
    const [ejercicio] = preparar(rutinas[0]).ejercicios;

    expect(descarga).toBe(true);
    expect(ejercicio.previsto!.series).toBe(2);
    expect(ejercicio.previsto!.esfuerzo).toEqual({ escala: 'rir', rango: [3, 4] });
  });
});

describe('sustituir', () => {
  it('recuerda el planificado, también al cambiar dos veces', () => {
    const [original] = preparar().ejercicios;
    const cambiado = sustituir(sustituir(original, 'a', 'polea'), 'b', 'maquina');

    expect(cambiado.sustituyeA).toBe('press-banca-barra');
    expect(cambiado.ejercicioId).toBe('b');
    expect(cambiado.previsto).toBe(original.previsto);
    expect(sustituir(cambiado, 'press-banca-barra', 'barra').sustituyeA).toBeNull();
  });

  it('no marca sustitución en un ejercicio agregado', () => {
    expect(sustituir(ejercicioNuevo('a', 'barra'), 'b', 'barra').sustituyeA).toBeNull();
  });
});

describe('validarSerie', () => {
  it('admite cero repeticiones y exige repeticiones o tiempo', () => {
    expect(validarSerie('barra', serie({ repeticiones: 0 }))).toBeNull();
    expect(validarSerie('barra', serie({ repeticiones: null }))).toBe('medida');
    expect(validarSerie('barra', serie({ repeticiones: NaN }))).toBe('medida');
    expect(validarSerie('barra', serie({ repeticiones: 8.5 }))).toBe('medida');
    expect(validarSerie('barra', serie({ repeticiones: null, duracionSeg: 0 }))).toBe('medida');
  });

  it('exige kg solo en los tipos con carga', () => {
    expect(validarSerie('barra', serie({ kg: null }))).toBe('kg');
    expect(validarSerie('barra', serie({ kg: -1 }))).toBe('kg');
    expect(validarSerie('corporal', serie({ kg: -20 }))).toBeNull();
    expect(validarSerie('corporal', serie({ kg: null }))).toBeNull();
    expect(validarSerie('sin-carga', serie({ kg: null }))).toBeNull();
  });

  it('rechaza una distancia que no sea positiva', () => {
    expect(validarSerie('sin-carga', serie({ kg: null, distanciaM: 0 }))).toBe('distancia');
  });
});

describe('serieInicial', () => {
  it('copia la serie anterior sin la nota', () => {
    const anterior = serie({ kg: 80, esfuerzo: { rir: 'mas-de-2' }, nota: 'agarre ancho' });
    const { medida, serie: inicial } = serieInicial(conSeries(serie(), anterior));

    expect(medida).toBe('repeticiones');
    expect(inicial.kg).toBe(80);
    expect(inicial.esfuerzo).toEqual({ rir: 'mas-de-2' });
    expect(inicial.nota).toBeUndefined();
  });

  it('en la primera serie deja los valores vacíos y toma la medida del plan', () => {
    const ejercicio = {
      ...conSeries(),
      previsto: planificado({ repeticiones: null, duracionSeg: [30, 45], porLado: true }),
    };
    const { medida, serie: inicial } = serieInicial(ejercicio);

    expect(medida).toBe('tiempo');
    expect(inicial.kg).toBeNull();
    expect(inicial.duracionSeg).toBeNull();
    expect(inicial.porLado).toBe(true);
  });
});

describe('resumirSesion', () => {
  it('no cuenta calentamientos ni dropsets, y los omitidos siguen siendo previstos', () => {
    const sesion = preparar(rutina({ ejercicios: [planificado(), planificado()] }));
    sesion.ejercicios[0].series = conSeries(
      serie({ tipo: 'calentamiento' }),
      serie(),
      serie({ tipo: 'superserie' }),
      serie({ tipo: 'dropset' }),
    ).series;
    sesion.ejercicios[1].omitido = true;

    expect(resumirSesion(sesion)).toEqual({
      hechas: 2,
      extra: 0,
      previstas: 6,
      faltantes: 1,
      anotadas: 4,
    });
  });

  it('cuenta aparte lo que excede lo previsto', () => {
    const sesion = preparar(rutina({ ejercicios: [planificado({ series: 1 }), planificado()] }));
    sesion.ejercicios[0].series = conSeries(serie(), serie()).series;
    sesion.ejercicios.push(conSeries(serie()));

    expect(resumirSesion(sesion)).toMatchObject({
      hechas: 1,
      extra: 2,
      previstas: 4,
      faltantes: 3,
    });
  });
});

describe('duracionHasta', () => {
  it('nunca es negativa, aunque se atrase el reloj', () => {
    const inicio = '2026-01-05T18:00:00.000Z';

    expect(duracionHasta(inicio, new Date('2026-01-05T19:00:00.000Z'))).toBe(3600);
    expect(duracionHasta(inicio, new Date('2026-01-05T17:00:00.000Z'))).toBe(0);
  });
});
