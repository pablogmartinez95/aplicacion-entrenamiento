import { Ejercicio } from '../core/ejercicio';
import { CATALOGO } from '../data/catalogo';
import { leerPlan } from './plan-importado';
import { crearPrompt, DatosPrompt } from './prompt-plan';

const sinDatos: DatosPrompt = {
  objetivo: '',
  dias: '',
  minutos: '',
  experiencia: '',
  equipamiento: '',
  lesiones: '',
};

const catalogo: Ejercicio[] = CATALOGO.map((e) => ({ ...e, propio: false }));

describe('crearPrompt', () => {
  it('pone un ejemplo que la app sabe importar, con ids del catálogo', () => {
    const resultado = leerPlan(crearPrompt(sinDatos, catalogo), catalogo);

    expect(resultado).toMatchObject({ plan: { pendientes: [] } });
  });

  it('solo incluye los datos completados', () => {
    const vacio = crearPrompt(sinDatos, catalogo);
    const prompt = crearPrompt({ ...sinDatos, objetivo: ' Ganar fuerza ' }, catalogo);

    expect(vacio).not.toContain('Sobre mí');
    expect(prompt).toContain('- Objetivo: Ganar fuerza\n');
    expect(prompt).not.toContain('Experiencia:');
  });

  it('lista también los ejercicios propios', () => {
    const propio: Ejercicio = {
      id: 'abc',
      nombre: 'Remo raro',
      tipo: 'otro',
      grupo: 'espalda',
      propio: true,
    };

    expect(crearPrompt(sinDatos, [...catalogo, propio])).toContain('- abc | Remo raro | otro');
  });
});
