import { TestBed } from '@angular/core/testing';
import { AjustesRepository } from '../../data/ajustes.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { Aviso, Notificaciones } from '../../platform/notificaciones';
import { TemporizadorDescanso } from './descanso';

function crear({ avisar = true } = {}) {
  const anotarDescanso = vi.fn(async (_serieId: string, _segundos: number) => undefined);
  const programarDescanso = vi.fn(async (_aviso: Aviso) => undefined);
  const cancelarDescanso = vi.fn(async () => undefined);
  TestBed.configureTestingModule({
    providers: [
      { provide: SesionesRepository, useValue: { anotarDescanso } },
      { provide: AjustesRepository, useValue: { avisos: async () => ({ descanso: avisar }) } },
      { provide: Notificaciones, useValue: { programarDescanso, cancelarDescanso } },
    ],
  });
  return {
    temporizador: TestBed.inject(TemporizadorDescanso),
    anotarDescanso,
    programarDescanso,
    cancelarDescanso,
  };
}

/** La app a la vista u oculta. */
function visibilidad(estado: 'visible' | 'hidden') {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(estado);
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('TemporizadorDescanso', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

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

  it('programa el aviso para justo después del objetivo, también al agregar segundos', async () => {
    const { temporizador, programarDescanso } = crear();
    const inicio = Date.now();

    temporizador.iniciar('a', 's', [60, 60]);
    await vi.advanceTimersByTimeAsync(0);
    temporizador.agregar(15);
    await vi.advanceTimersByTimeAsync(0);

    expect(programarDescanso.mock.calls.map(([a]) => a.momento.getTime() - inicio)).toEqual([
      61_000, 76_000,
    ]);
  });

  it('no programa si el aviso está apagado, no hay objetivo o ya se canceló', async () => {
    const apagado = crear({ avisar: false });
    apagado.temporizador.iniciar('a', 's', [60, 60]);
    await vi.advanceTimersByTimeAsync(0);
    expect(apagado.programarDescanso).not.toHaveBeenCalled();

    TestBed.resetTestingModule();
    const { temporizador, programarDescanso } = crear();
    temporizador.iniciar('a', 's', null);
    temporizador.iniciar('a', 't', [60, 60]);
    temporizador.detener();
    await vi.advanceTimersByTimeAsync(0);
    expect(programarDescanso).not.toHaveBeenCalled();
  });

  it('con la app a la vista cancela la notificación antes de que aparezca', async () => {
    const { temporizador, cancelarDescanso } = crear();

    temporizador.iniciar('a', 's', [60, 60]);
    cancelarDescanso.mockClear();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(cancelarDescanso).toHaveBeenCalledTimes(1);
  });

  it('con la app oculta deja la notificación y la quita al volver', async () => {
    const { temporizador, anotarDescanso, cancelarDescanso } = crear();

    temporizador.iniciar('a', 's', [60, 60]);
    visibilidad('hidden');
    cancelarDescanso.mockClear();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(anotarDescanso).toHaveBeenCalledExactlyOnceWith('s', 60);
    expect(temporizador.actual()).toBeNull();
    expect(cancelarDescanso).not.toHaveBeenCalled();

    visibilidad('visible');
    expect(cancelarDescanso).toHaveBeenCalledTimes(1);
  });
});
