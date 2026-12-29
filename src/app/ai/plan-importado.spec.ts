import { Ejercicio } from '../core/ejercicio';
import { extraerJson, leerPlan, PlanImportado, resolverPendientes } from './plan-importado';

const ejercicio = (id: string, nombre: string): Ejercicio => ({
  id,
  nombre,
  tipo: 'barra',
  grupo: 'pecho',
  propio: false,
});

const catalogo = [
  ejercicio('press-banca-barra', 'Press banca con barra'),
  ejercicio('plancha', 'Plancha'),
  ejercicio('sentadilla-bulgara', 'Sentadilla búlgara'),
];

const press = { ejercicioId: 'press-banca-barra', series: 3, repeticiones: [5, 8] };

function plan(cambios: object = {}): string {
  return JSON.stringify({
    formato: 'openfit.plan-entrenamiento',
    version: 1,
    nombre: 'Torso-pierna',
    rutinas: [{ nombre: 'Torso A', dia: 'lunes', ejercicios: [press] }],
    ...cambios,
  });
}

const conEjercicios = (...ejercicios: object[]) =>
  plan({ rutinas: [{ nombre: 'Torso A', dia: 'lunes', ejercicios }] });

function leido(texto: string): PlanImportado {
  const resultado = leerPlan(texto, catalogo);
  if ('errores' in resultado) {
    throw new Error(JSON.stringify(resultado.errores));
  }
  return resultado.plan;
}

function errores(texto: string) {
  const resultado = leerPlan(texto, catalogo);
  return 'errores' in resultado ? resultado.errores : [];
}

describe('extraerJson', () => {
  it('ignora el texto y las llaves de alrededor', () => {
    const texto = `Usa {esto} y "aquello {".\n\`\`\`json\n${plan({ nombre: 'Con } llave' })}\n\`\`\`\nÉxitos.`;

    expect(extraerJson(texto)?.['nombre']).toBe('Con } llave');
  });

  it('se queda con el último plan', () => {
    const texto = `${plan({ nombre: 'Borrador' })} y el final: ${plan({ nombre: 'Final' })}`;

    expect(extraerJson(texto)?.['nombre']).toBe('Final');
  });
});

describe('leerPlan', () => {
  it('importa un plan de 5 días sin perder datos', () => {
    const rutina = (dia: string) => ({
      nombre: `Rutina ${dia}`,
      dia,
      ejercicios: [
        { ...press, rir: [2, 2], descansoSeg: [150, 180] },
        { ejercicioId: 'plancha', series: 3, duracionSeg: [30, 60] },
        {
          ejercicioId: 'sentadilla-bulgara',
          series: 2,
          repeticiones: 10,
          porLado: true,
          rpe: [7, 8],
          progresion: { tipo: 'semanal', incrementoKg: 2.5 },
        },
      ],
    });
    const ciclo = { semanas: 5, descarga: { semana: 5, reduccionSeries: 0.45, rir: [3, 4] } };
    const dias = ['lunes', 'Martes', 'Miércoles', 'jueves', 'sábado'];

    const { contenido, pendientes } = leido(
      plan({ progresion: { tipo: 'repeticiones-rir' }, ciclo, rutinas: dias.map(rutina) }),
    );

    expect(pendientes).toEqual([]);
    expect(contenido.progresion).toEqual({ tipo: 'repeticiones-rir' });
    expect(contenido.ciclo).toEqual(ciclo);
    expect(contenido.rutinas.map((r) => r.dia)).toEqual([
      'lunes',
      'martes',
      'miercoles',
      'jueves',
      'sabado',
    ]);
    expect(new Set(contenido.rutinas.map((r) => r.clave)).size).toBe(5);
    expect(contenido.rutinas[0].ejercicios).toEqual([
      {
        ejercicioId: 'press-banca-barra',
        series: 3,
        repeticiones: [5, 8],
        duracionSeg: null,
        porLado: false,
        esfuerzo: { escala: 'rir', rango: [2, 2] },
        descansoSeg: [150, 180],
        progresion: null,
      },
      {
        ejercicioId: 'plancha',
        series: 3,
        repeticiones: null,
        duracionSeg: [30, 60],
        porLado: false,
        esfuerzo: null,
        descansoSeg: null,
        progresion: null,
      },
      {
        ejercicioId: 'sentadilla-bulgara',
        series: 2,
        repeticiones: [10, 10],
        duracionSeg: null,
        porLado: true,
        esfuerzo: { escala: 'rpe', rango: [7, 8] },
        descansoSeg: null,
        progresion: { tipo: 'semanal', incrementoKg: 2.5 },
      },
    ]);
  });

  it('distingue un texto sin plan de un JSON cortado', () => {
    expect(errores('Claro, aquí va tu plan.')).toEqual([{ clave: 'sin-json' }]);
    expect(errores(plan().slice(0, -20))).toEqual([{ clave: 'json' }]);
  });

  it('rechaza otra versión', () => {
    expect(errores(plan({ version: 2 }))).toEqual([{ clave: 'version' }]);
  });

  it('informa todos los errores con su lugar', () => {
    const texto = plan({
      nombre: '',
      ciclo: { semanas: 4, descarga: { semana: 4, reduccionSeries: 45, rir: [3, 4] } },
      rutinas: [
        {
          nombre: 'Torso A',
          dia: 'feriado',
          ejercicios: [
            { ...press, series: '3' },
            { ...press, repeticiones: [8.5, 10] },
            { ...press, rir: 2, rpe: 8 },
          ],
        },
        { dia: 'lunes', ejercicios: [] },
      ],
    });

    expect(errores(texto)).toEqual([
      { clave: 'nombre' },
      { clave: 'ciclo' },
      { clave: 'dia', rutina: 'Torso A' },
      { clave: 'series', rutina: 'Torso A', ejercicio: 1 },
      { clave: 'objetivo', rutina: 'Torso A', ejercicio: 2 },
      { clave: 'rir-y-rpe', rutina: 'Torso A', ejercicio: 3 },
      { clave: 'rutina-sin-nombre', rutina: 2 },
      { clave: 'rutina-vacia', rutina: 2 },
    ]);
  });

  it('asocia por nombre si el id no existe', () => {
    const { contenido, pendientes } = leido(
      conEjercicios({ ...press, ejercicioId: 'inventado', nombre: 'PRESS banca con  barra' }),
    );

    expect(contenido.rutinas[0].ejercicios[0].ejercicioId).toBe('press-banca-barra');
    expect(pendientes).toEqual([]);
  });

  it('pide resolver una sola vez cada ejercicio desconocido', () => {
    const { contenido, pendientes } = leido(
      conEjercicios(
        { nombre: 'Remo Pendlay', series: 3, repeticiones: 5 },
        { nombre: 'remo pendlay', series: 2, repeticiones: 8 },
      ),
    );

    expect(pendientes).toEqual([{ clave: 'Remo Pendlay', nombre: 'Remo Pendlay' }]);

    const resuelto = resolverPendientes(contenido, new Map([['Remo Pendlay', 'propio-1']]));

    expect(resuelto.rutinas[0].ejercicios.map((e) => e.ejercicioId)).toEqual([
      'propio-1',
      'propio-1',
    ]);
  });
});
