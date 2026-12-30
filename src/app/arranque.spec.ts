import { TestBed } from '@angular/core/testing';
import { Arranque } from './arranque';
import { BaseDatos } from './data/base-datos';
import { EjerciciosRepository } from './data/ejercicios.repository';
import { PerfilRepository } from './data/perfil.repository';

function crear(
  abrir: () => Promise<void>,
  sincronizarCatalogo: () => Promise<void> = () => Promise.resolve(),
  obtener: () => Promise<{ fechaNacimiento: string } | null> = () => Promise.resolve(null),
): Arranque {
  TestBed.configureTestingModule({
    providers: [
      { provide: BaseDatos, useValue: { abrir } },
      { provide: EjerciciosRepository, useValue: { sincronizarCatalogo } },
      { provide: PerfilRepository, useValue: { obtener } },
    ],
  });
  return TestBed.inject(Arranque);
}

describe('Arranque', () => {
  it('queda listo cuando la base de datos abre', async () => {
    const arranque = crear(() => Promise.resolve());

    await arranque.iniciar();

    expect(arranque.estado()).toBe('listo');
  });

  it.each([
    [null, false],
    [{ fechaNacimiento: '1990-05-10' }, true],
    [{ fechaNacimiento: '2020-05-10' }, false],
  ])('con el perfil %o, conPerfil es %s', async (perfil, esperado) => {
    const arranque = crear(
      () => Promise.resolve(),
      undefined,
      () => Promise.resolve(perfil),
    );

    await arranque.iniciar();

    expect(arranque.conPerfil()).toBe(esperado);
  });

  it('informa si no se puede leer el perfil', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const arranque = crear(
      () => Promise.resolve(),
      undefined,
      () => Promise.reject(new Error('sin perfil')),
    );

    await arranque.iniciar();

    expect(arranque.estado()).toBe('error');
  });

  it('informa el error sin propagarlo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const arranque = crear(() => Promise.reject(new Error('sin base')));

    await arranque.iniciar();

    expect(arranque.estado()).toBe('error');
  });

  it('informa si no se puede cargar el catálogo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const arranque = crear(
      () => Promise.resolve(),
      () => Promise.reject(new Error('sin catálogo')),
    );

    await arranque.iniciar();

    expect(arranque.estado()).toBe('error');
  });
});
