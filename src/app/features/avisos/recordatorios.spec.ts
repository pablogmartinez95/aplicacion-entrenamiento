import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Arranque } from '../../arranque';
import { contenidoVacio } from '../../core/plan';
import { AjustesRepository } from '../../data/ajustes.repository';
import { PlanesRepository } from '../../data/planes.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { Aviso, Notificaciones } from '../../platform/notificaciones';
import { Recordatorios } from './recordatorios';

function crear() {
  const ajustes = { descanso: false, entrenamiento: true, hora: '18:00' };
  const permisos = { concedido: true };
  const programarEntrenamientos = vi.fn(async (_avisos: Aviso[]) => undefined);
  const plan = {
    contenido: {
      ...contenidoVacio(),
      rutinas: [{ clave: 'a', nombre: 'Torso', dia: 'lunes', ejercicios: [] }],
    },
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: Arranque, useValue: { estado: signal('cargando') } },
      { provide: AjustesRepository, useValue: { cambios: signal(0), avisos: async () => ajustes } },
      {
        provide: PlanesRepository,
        useValue: { cambios: signal(0), obtenerActivo: async () => plan },
      },
      {
        provide: SesionesRepository,
        useValue: {
          cambios: signal(0),
          rutinasHechas: async () => [],
          enCurso: async () => null,
        },
      },
      {
        provide: Notificaciones,
        useValue: {
          disponible: true,
          permiso: async () => permisos.concedido,
          alarmasExactas: async () => true,
          programarEntrenamientos,
        },
      },
    ],
  });
  return {
    recordatorios: TestBed.inject(Recordatorios),
    programarEntrenamientos,
    ajustes,
    permisos,
  };
}

describe('Recordatorios', () => {
  it('programa las rutinas del plan activo y no repite si nada cambió', async () => {
    const { recordatorios, programarEntrenamientos } = crear();

    await recordatorios.actualizar();
    await recordatorios.actualizar();

    expect(programarEntrenamientos).toHaveBeenCalledTimes(1);
    expect(programarEntrenamientos.mock.calls[0][0][0]).toMatchObject({ texto: 'Torso' });
  });

  it('al apagarlo quita los pendientes', async () => {
    const { recordatorios, programarEntrenamientos, ajustes } = crear();

    await recordatorios.actualizar();
    ajustes.entrenamiento = false;
    await recordatorios.actualizar();

    expect(programarEntrenamientos).toHaveBeenLastCalledWith([]);
  });

  it('vuelve a programar al cambiar un permiso', async () => {
    const { recordatorios, programarEntrenamientos, permisos } = crear();
    permisos.concedido = false;

    await recordatorios.actualizar();
    permisos.concedido = true;
    await recordatorios.actualizar();

    expect(programarEntrenamientos).toHaveBeenCalledTimes(2);
  });
});
