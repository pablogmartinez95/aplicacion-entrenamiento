import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications, LocalNotificationSchema } from '@capacitor/local-notifications';
import { TEXTOS } from '../textos';

export interface Aviso {
  momento: Date;
  titulo: string;
  texto: string;
}

const ID_DESCANSO = 1;
const CANAL_DESCANSO = 'descanso';
const CANAL_ENTRENAMIENTO = 'entrenamiento';

/**
 * Notificaciones locales de Android; en el navegador no hace nada. El plugin pide permisos por su
 * cuenta al programar, así que antes se consultan: programar nunca abre nada.
 */
@Injectable({ providedIn: 'root' })
export class Notificaciones {
  readonly disponible = Capacitor.getPlatform() === 'android';
  private cola: Promise<unknown> = Promise.resolve();
  private canales: Promise<void> | undefined;

  async permiso(): Promise<boolean> {
    return this.disponible && (await LocalNotifications.checkPermissions()).display === 'granted';
  }

  async pedirPermiso(): Promise<boolean> {
    return this.disponible && (await LocalNotifications.requestPermissions()).display === 'granted';
  }

  /** El permiso "Alarmas y recordatorios": sin él, Android puede demorar los avisos. */
  async alarmasExactas(): Promise<boolean> {
    return (
      this.disponible &&
      (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted'
    );
  }

  /** Abre la pantalla de Android donde se concede. */
  async pedirAlarmasExactas(): Promise<boolean> {
    return (
      this.disponible &&
      (await LocalNotifications.changeExactNotificationSetting()).exact_alarm === 'granted'
    );
  }

  programarDescanso(aviso: Aviso): Promise<void> {
    return this.enCola(() => this.programar(CANAL_DESCANSO, [[ID_DESCANSO, aviso]]));
  }

  /** Cancela el aviso pendiente y quita el que ya se haya mostrado. */
  cancelarDescanso(): Promise<void> {
    return this.enCola(async () => {
      await LocalNotifications.cancel({ notifications: [{ id: ID_DESCANSO }] });
      await LocalNotifications.removeDeliveredNotificationsById({ ids: [ID_DESCANSO] });
    });
  }

  /** Reemplaza los pendientes. Los que ya se mostraron se dejan. */
  programarEntrenamientos(avisos: Aviso[]): Promise<void> {
    return this.enCola(async () => {
      const { notifications } = await LocalNotifications.getPending();
      const anteriores = notifications.filter((n) => n.id !== ID_DESCANSO);
      if (anteriores.length > 0) {
        await LocalNotifications.cancel({ notifications: anteriores.map(({ id }) => ({ id })) });
      }
      // Un id por fecha, para no pisar el aviso ya mostrado de otro día.
      await this.programar(
        CANAL_ENTRENAMIENTO,
        avisos.map((a) => [idDeFecha(a.momento), a]),
      );
    });
  }

  /** En orden: si no, un "cancelar" podría adelantarse al "programar" anterior. */
  private enCola(operacion: () => Promise<void>): Promise<void> {
    if (!this.disponible) {
      return Promise.resolve();
    }
    const resultado = this.cola.then(operacion);
    this.cola = resultado.catch(() => undefined);
    return resultado;
  }

  private async programar(canal: string, avisos: [number, Aviso][]): Promise<void> {
    // Uno ya pasado se mostraría en el momento.
    const futuros = avisos.filter(([, a]) => a.momento.getTime() > Date.now());
    if (futuros.length === 0 || !(await this.permiso())) {
      return;
    }
    await this.crearCanales();
    const exacto = await this.alarmasExactas();
    await LocalNotifications.schedule({
      notifications: futuros.map(([id, { momento, titulo, texto }]): LocalNotificationSchema => ({
        id,
        title: titulo,
        body: texto,
        channelId: canal,
        schedule: { at: momento, allowWhileIdle: true },
        isExactNotification: exacto,
        autoCancel: true,
      })),
    });
  }

  private crearCanales(): Promise<void> {
    this.canales ??= Promise.all([
      LocalNotifications.createChannel({
        id: CANAL_DESCANSO,
        name: TEXTOS.avisos.canalDescanso,
        importance: 4,
        vibration: true,
      }),
      LocalNotifications.createChannel({
        id: CANAL_ENTRENAMIENTO,
        name: TEXTOS.avisos.canalEntrenamiento,
        importance: 3,
        vibration: true,
      }),
    ]).then(() => undefined);
    return this.canales;
  }
}

function idDeFecha(fecha: Date): number {
  return fecha.getFullYear() * 10_000 + (fecha.getMonth() + 1) * 100 + fecha.getDate();
}
