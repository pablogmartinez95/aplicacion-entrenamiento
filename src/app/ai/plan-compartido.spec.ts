import { Ejercicio } from '../core/ejercicio';
import { planificado, rutina } from '../core/datos-de-prueba';
import { ContenidoPlan } from '../core/plan';
import { Compartido, crearCodigo, leerCodigo, TipoCompartido } from './plan-compartido';

const press: Ejercicio = {
  id: 'press-banca-barra',
  nombre: 'Press banca con barra',
  tipo: 'barra',
  grupo: 'pecho',
  propio: false,
};
const propio: Ejercicio = {
  id: 'abc',
  nombre: 'Remo raro',
  tipo: 'polea',
  grupo: 'espalda',
  propio: true,
};

const contenido: ContenidoPlan = {
  progresion: { tipo: 'repeticiones' },
  ciclo: { semanas: 4, descarga: { semana: 4, reduccionSeries: 0.5, rir: [3, 4] } },
  rutinas: [
    rutina({
      ejercicios: [
        planificado({ esfuerzo: { escala: 'rpe', rango: [7, 8] }, descansoSeg: [90, 120] }),
        planificado({ ejercicioId: 'abc', porLado: true }),
      ],
    }),
  ],
};

async function codigo(tipo: TipoCompartido = 'plan'): Promise<string> {
  return (await crearCodigo(tipo, 'Torso', contenido, [press, propio]))!;
}

async function leido(texto: string, ejercicios = [press, propio]): Promise<Compartido> {
  const resultado = await leerCodigo(texto, ejercicios);
  if ('error' in resultado) {
    throw new Error(resultado.error);
  }
  return resultado;
}

describe('códigos para compartir', () => {
  it('devuelve el mismo plan que se compartió', async () => {
    const { tipo, plan } = await leido(await codigo());

    expect(tipo).toBe('plan');
    expect(plan.nombre).toBe('Torso');
    expect(plan.contenido).toEqual({
      ...contenido,
      rutinas: [{ ...contenido.rutinas[0], clave: expect.any(String) }],
    });
  });

  it('distingue una rutina por su prefijo', async () => {
    const texto = await codigo('rutina');

    expect(texto).toMatch(/^RUTINA-[\w-]+-[0-9a-f]{8}$/);
    expect((await leido(texto)).tipo).toBe('rutina');
  });

  it('lleva los datos de los ejercicios propios que el otro no tiene', async () => {
    const { plan, propios } = await leido(await codigo(), [press]);

    expect(plan.pendientes).toEqual([{ clave: 'Remo raro', nombre: 'Remo raro' }]);
    expect(propios.get('Remo raro')).toEqual({
      nombre: 'Remo raro',
      tipo: 'polea',
      grupo: 'espalda',
    });
  });

  it('lo encuentra dentro de un mensaje y partido en líneas', async () => {
    const partido = (await codigo()).replace(/(.{20})/g, '$1\n');

    expect((await leido(`Te paso mi plan:\n${partido}\n¡Suerte!`)).plan.nombre).toBe('Torso');
  });

  it('rechaza un código cortado, alterado o con otro prefijo', async () => {
    const texto = await codigo();

    for (const malo of [texto.slice(0, -3), texto.replace('PLAN-', 'RUTINA-'), 'PLAN-abc']) {
      expect(await leerCodigo(malo, [press])).toEqual({ error: 'danado' });
    }
    expect(await leerCodigo('hola', [press])).toEqual({ error: 'sin-codigo' });
  });

  it('no genera un código de un plan incompleto', async () => {
    const vacio = { ...contenido, rutinas: [] };

    expect(await crearCodigo('plan', 'Vacío', vacio, [press])).toBeNull();
  });
});
