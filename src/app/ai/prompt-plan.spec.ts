import { Ejercicio } from '../core/ejercicio';
import { CATALOGO } from '../data/catalogo';
import { perfilVacio } from '../core/perfil';
import { leerPlan } from './plan-importado';
import { crearPrompt, datosDePerfil } from './prompt-plan';

const sinDatos = datosDePerfil(null, null, '2026-12-29');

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

  it('cuenta la edad, pero no el nombre ni la fecha de nacimiento', () => {
    const perfil = {
      ...perfilVacio(),
      nombre: 'Ana',
      apellido: 'Ficticia',
      fechaNacimiento: '1990-05-10',
      alturaCm: 175,
      nivel: 'medio' as const,
      dias: 4,
    };
    const prompt = crearPrompt(datosDePerfil(perfil, 70.5, '2026-12-29'), catalogo);

    expect(prompt).toContain('- Edad: 36\n- Altura (cm): 175\n- Peso corporal (kg): 70,5\n');
    expect(prompt).toContain('- Nivel de estado físico: medio\n- Días por semana: 4\n');
    expect(prompt).not.toMatch(/Ana\b|Ficticia|1990/);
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
