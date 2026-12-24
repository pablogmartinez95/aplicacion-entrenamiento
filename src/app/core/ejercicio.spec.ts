import { Ejercicio, filtrarEjercicios, validarEjercicio } from './ejercicio';

function ejercicio(datos: Partial<Ejercicio> = {}): Ejercicio {
  return {
    id: 'a',
    nombre: 'Extensión de tríceps en polea',
    tipo: 'polea',
    grupo: 'triceps',
    propio: false,
    ...datos,
  };
}

const triceps = ejercicio();
const press = ejercicio({
  id: 'b',
  nombre: 'Press banca con barra',
  tipo: 'barra',
  grupo: 'pecho',
});
const abdominal = ejercicio({ id: 'c', nombre: 'Abdominal en polea', grupo: 'abdominales' });
const todos = [triceps, press, abdominal];

describe('filtrarEjercicios', () => {
  it('ordena por nombre', () => {
    expect(filtrarEjercicios(todos, '', null)).toEqual([abdominal, triceps, press]);
  });

  it('ignora tildes y mayúsculas', () => {
    expect(filtrarEjercicios(todos, 'TRICEPS', null)).toEqual([triceps]);
  });

  it('busca todas las palabras, en cualquier orden', () => {
    expect(filtrarEjercicios(todos, 'barra  press', null)).toEqual([press]);
  });

  it('filtra por grupo', () => {
    expect(filtrarEjercicios(todos, 'polea', 'abdominales')).toEqual([abdominal]);
  });
});

describe('validarEjercicio', () => {
  it('exige un nombre', () => {
    expect(validarEjercicio({ nombre: '   ' }, todos)).toBe('nombre-vacio');
  });

  it('rechaza un nombre que ya existe, aunque cambien tildes o espacios', () => {
    expect(validarEjercicio({ nombre: ' press  BANCA con barra ' }, todos)).toBe('nombre-repetido');
  });

  it('permite guardar un ejercicio sin cambiarle el nombre', () => {
    expect(validarEjercicio({ id: 'b', nombre: 'Press banca con barra' }, todos)).toBeNull();
  });
});
