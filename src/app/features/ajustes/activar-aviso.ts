import { AjustesRepository } from '../../data/ajustes.repository';
import { Notificaciones } from '../../platform/notificaciones';

/** `falta-exacta`: quedó encendido, pero Android puede demorarlo. */
export type ResultadoAviso = 'ok' | 'sin-permiso' | 'falta-exacta';

/** Enciende o apaga un aviso. Sin permiso de notificaciones no se enciende. */
export async function cambiarAviso(
  aviso: 'descanso' | 'entrenamiento',
  activo: boolean,
  ajustes: Pick<AjustesRepository, 'guardarAvisos'>,
  notificaciones: Pick<Notificaciones, 'permiso' | 'pedirPermiso' | 'alarmasExactas'>,
): Promise<ResultadoAviso> {
  if (activo && !((await notificaciones.permiso()) || (await notificaciones.pedirPermiso()))) {
    return 'sin-permiso';
  }
  await ajustes.guardarAvisos({ [aviso]: activo });
  // Solo el descanso necesita ser puntual al segundo.
  if (activo && aviso === 'descanso' && !(await notificaciones.alarmasExactas())) {
    return 'falta-exacta';
  }
  return 'ok';
}
