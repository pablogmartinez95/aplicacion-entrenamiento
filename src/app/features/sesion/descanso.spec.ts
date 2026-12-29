import { TestBed } from '@angular/core/testing';
import { SesionesRepository } from '../../data/sesiones.repository';
import { TemporizadorDescanso } from './descanso';

function crear() {
  const anotarDescanso = vi.fn(async (_serieId: string, _segundos: number) => undefined);
  TestBed.configureTestingModule({
    providers: [{ provide: SesionesRepository, useValue: { anotarDescanso } }],
  });
  return { temporizador: TestBed.inject(TemporizadorDescanso), anotarDescanso };
}

describe('TemporizadorDescanso', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('al cumplirse anota el objetivo y termina', async () => {
    const { temporizador, anotarDescanso } = crear();

    temporizador.iniciar('a', 's', [120, 180]);
    await vi.advanceTimersByTimeAsync(120_000);

    expect(anotarDescanso).toHaveBeenCalledExactlyOnceWith('s', 120);
    expect(temporizador.actual()).toBeNull();
    expect(temporizador.guardados()).toBe(1);
  });

  it('al cerrarlo antes anota lo que va', async () => {
    const { temporizador, anotarDescanso } = crear();

    temporizador.iniciar('a', 's', [120, 120]);
    await vi.advanceTimersByTimeAsync(45_000);
    await temporizador.cerrar();

    expect(anotarDescanso).toHaveBeenCalledExactlyOnceWith('s', 45);
  });

  it('agregar segundos aplaza el final', async () => {
    const { temporizador, anotarDescanso } = crear();

    temporizador.iniciar('a', 's', [60, 60]);
    temporizador.agregar(15);
    await vi.advanceTimersByTimeAsync(74_000);
    expect(anotarDescanso).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1_000);

    expect(anotarDescanso).toHaveBeenCalledExactlyOnceWith('s', 75);
  });

  it('no anota el descanso cancelado ni el que quedó sin cerrar', async () => {
    const { temporizador, anotarDescanso } = crear();

    temporizador.iniciar('a', 's', [60, 60]);
    temporizador.iniciar('a', 't', null);
    temporizador.detener();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(anotarDescanso).not.toHaveBeenCalled();
  });
});
