import { effect, inject, Injectable, untracked } from '@angular/core';
import { Arranque } from '../../arranque';
import { proximosEntrenamientos } from '../../core/avisos';
import { fechaLocal } from '../../core/fecha';
import { AjustesRepository } from '../../data/ajustes.repository';
import { PlanesRepository } from '../../data/planes.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { Aviso, Notificaciones } from '../../platform/notificaciones';
import { TEXTOS } from '../../textos';

/** Mantiene programados los avisos de entrenamiento según el plan activo y lo ya hecho. */
@Injectable({ providedIn: 'root' })
export class Recordatorios {
  private readonly arranque = inject(Arranque);
  private readonly ajustes = inject(AjustesRepository);
  private readonly planes = inject(PlanesRepository);
  private readonly sesiones = inject(SesionesRepository);
  private readonly notificaciones = inject(Notificaciones);
  /** Lo último programado, para no repetirlo. */
  private programado: string | undefined;
  private cola: Promise<void> = Promise.resolve();

  constructor() {
    effect(() => {
      this.ajustes.cambios();
      this.planes.cambios();
      this.sesiones.cambios();
      if (this.arranque.estado() === 'listo') {
        untracked(() => void this.actualizar());
      }
    });
    // Puede haber cambiado el día, la hora o un permiso.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.arranque.estado() === 'listo') {
        void this.actualizar();
      }
    });
  }

  /** En orden, para que un cálculo viejo no pise a uno nuevo. */
  actualizar(): Promise<void> {
    this.cola = this.cola
      .then(() => this.programar())
      .catch((error) => console.error('No se pudieron programar los avisos', error));
    return this.cola;
  }

  private async programar(): Promise<void> {
    if (!this.notificaciones.disponible) {
      return;
    }
    const [avisos, permiso, exactas] = await Promise.all([
      this.previstos(),
      this.notificaciones.permiso(),
      this.notificaciones.alarmasExactas(),
    ]);
    // Los permisos cuentan: al concederlos hay que volver a programar.
    const nuevo = JSON.stringify([permiso, exactas, avisos]);
    if (nuevo !== this.programado) {
      await this.notificaciones.programarEntrenamientos(avisos);
      this.programado = nuevo;
    }
  }

  private async previstos(): Promise<Aviso[]> {
    const { entrenamiento, hora } = await this.ajustes.avisos();
    const plan = entrenamiento ? await this.planes.obtenerActivo() : null;
    if (!plan) {
      return [];
    }
    const ahora = new Date();
    const [hechas, enCurso] = await Promise.all([
      this.sesiones.rutinasHechas(fechaLocal(ahora)),
      this.sesiones.enCurso(),
    ]);
    return proximosEntrenamientos(plan.contenido, hora, ahora, {
      hechasHoy: new Set(hechas),
      enCurso: enCurso !== null,
    }).map(({ momento, rutinas }) => ({
      momento,
      titulo: TEXTOS.avisos.entrenamientoTitulo,
      texto: rutinas.join(' · '),
    }));
  }
}
