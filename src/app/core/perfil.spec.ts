import { edadEn, esMayorDeEdad, Perfil, perfilVacio, validarPerfil } from './perfil';

const HOY = '2026-12-29';

function perfil(datos: Partial<Perfil> = {}): Perfil {
  return { ...perfilVacio(), fechaNacimiento: '1990-05-10', ...datos };
}

describe('edad', () => {
  it('cumple 18 ese día y no el anterior', () => {
    expect(esMayorDeEdad('2008-12-29', HOY)).toBe(true);
    expect(esMayorDeEdad('2008-12-30', HOY)).toBe(false);
  });

  it('quien nació un 29 de febrero cumple el 1 de marzo si no es bisiesto', () => {
    expect(edadEn('2008-02-29', '2026-02-28')).toBe(17);
    expect(edadEn('2008-02-29', '2026-03-01')).toBe(18);
  });
});

describe('validarPerfil', () => {
  it('basta con la fecha de nacimiento', () => {
    expect(validarPerfil(perfil(), HOY)).toBeNull();
  });

  it.each(['', '2027-01-01', '1990-02-30', '1990-13-01', '0090-05-10'])(
    'rechaza la fecha "%s"',
    (fechaNacimiento) => {
      expect(validarPerfil(perfil({ fechaNacimiento }), HOY)).toBe('fecha');
    },
  );

  it('no admite menores', () => {
    expect(validarPerfil(perfil({ fechaNacimiento: '2010-01-01' }), HOY)).toBe('menor');
  });

  it('revisa los números', () => {
    expect(validarPerfil(perfil({ alturaCm: 1.75 }), HOY)).toBe('altura');
    expect(validarPerfil(perfil({ alturaCm: NaN }), HOY)).toBe('altura');
    expect(validarPerfil(perfil(), HOY, 0)).toBe('peso');
    expect(validarPerfil(perfil({ dias: 8 }), HOY)).toBe('dias');
    expect(validarPerfil(perfil({ minutos: 1.5 }), HOY)).toBe('minutos');
    expect(validarPerfil(perfil({ alturaCm: 175, dias: 5, minutos: 60 }), HOY, 80.5)).toBeNull();
  });
});
