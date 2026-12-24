import { TestBed } from '@angular/core/testing';
import { Arranque } from './arranque';
import { BaseDatos } from './data/base-datos';
import { EjerciciosRepository } from './data/ejercicios.repository';

function crear(
  abrir: () => Promise<void>,
  sincronizarCatalogo: () => Promise<void> = () => Promise.resolve(),
): Arranque {
  TestBed.configureTestingModule({
    providers: [
      { provide: BaseDatos, useValue: { abrir } },
      { provide: EjerciciosRepository, useValue: { sincronizarCatalogo } },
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
