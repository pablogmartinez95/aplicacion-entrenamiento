import { cambiarAviso } from './activar-aviso';

function crear({ permiso = false, concede = true, exactas = true } = {}) {
  return {
    ajustes: { guardarAvisos: vi.fn(async () => undefined) },
    notificaciones: {
      permiso: vi.fn(async () => permiso),
      pedirPermiso: vi.fn(async () => concede),
      alarmasExactas: vi.fn(async () => exactas),
    },
  };
}

describe('cambiarAviso', () => {
  it('pide el permiso y enciende', async () => {
    const { ajustes, notificaciones } = crear();

    expect(await cambiarAviso('descanso', true, ajustes, notificaciones)).toBe('ok');
    expect(notificaciones.pedirPermiso).toHaveBeenCalled();
    expect(ajustes.guardarAvisos).toHaveBeenCalledWith({ descanso: true });
  });

  it('sin permiso no enciende', async () => {
    const { ajustes, notificaciones } = crear({ concede: false });

    expect(await cambiarAviso('descanso', true, ajustes, notificaciones)).toBe('sin-permiso');
    expect(ajustes.guardarAvisos).not.toHaveBeenCalled();
  });

  it('el descanso sin alarmas exactas queda encendido y lo informa', async () => {
    const { ajustes, notificaciones } = crear({ permiso: true, exactas: false });

    expect(await cambiarAviso('descanso', true, ajustes, notificaciones)).toBe('falta-exacta');
    expect(await cambiarAviso('entrenamiento', true, ajustes, notificaciones)).toBe('ok');
    expect(ajustes.guardarAvisos).toHaveBeenCalledTimes(2);
  });

  it('apagar no pide nada', async () => {
    const { ajustes, notificaciones } = crear();

    expect(await cambiarAviso('entrenamiento', false, ajustes, notificaciones)).toBe('ok');
    expect(notificaciones.pedirPermiso).not.toHaveBeenCalled();
    expect(ajustes.guardarAvisos).toHaveBeenCalledWith({ entrenamiento: false });
  });
});
