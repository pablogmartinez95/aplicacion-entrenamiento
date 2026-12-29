import { inject, Injectable, signal } from '@angular/core';
import { segundosDescansados } from '../../core/descanso';
import { Rango } from '../../core/plan';
import { AjustesRepository } from '../../data/ajustes.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { Notificaciones } from '../../platform/notificaciones';
import { TEXTOS } from '../../textos';

export interface Descanso {
  sesionId: string;
  /** La serie que se acaba de anotar. */
  serieId: string;
  inicioMs: number;
  /** El mínimo previsto, más lo que se haya agregado; `null` si el plan no lo indica. */
  objetivoSeg: number | null;
  previsto: Rango | null;
}

/** El aviso sale un instante después: con la app a la vista se cancela antes de que aparezca. */
const MARGEN_AVISO_MS = 1000;
/** Si el final se atiende con más demora que esta, ya no se vibra. */
const DEMORA_MAXIMA_MS = 2000;

/** El descanso en curso. Sigue corriendo al salir de la pantalla de la sesión. */
@Injectable({ providedIn: 'root' })
export class TemporizadorDescanso {
  private readonly sesiones = inject(SesionesRepository);
  private readonly ajustes = inject(AjustesRepository);
  private readonly notificaciones = inject(Notificaciones);
  private readonly estado = signal<Descanso | null>(null);
  private readonly anotados = signal(0);
  private aviso: ReturnType<typeof setTimeout> | undefined;
  /** Terminó con la app oculta: su notificación se quita al volver. */
  private porQuitar = false;

  readonly actual = this.estado.asReadonly();
  /** Cambia cada vez que un descanso queda guardado en su serie. */
  readonly guardados = this.anotados.asReadonly();

  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.porQuitar && !this.estado()) {
        this.porQuitar = false;
        this.cancelarAviso();
      }
    });
  }

  /** Un descanso anterior sin cerrar no se guarda: incluiría la serie recién hecha. */
  iniciar(sesionId: string, serieId: string, previsto: Rango | null): void {
    const objetivoSeg = previsto?.[0] || null;
    this.cambiar({ sesionId, serieId, inicioMs: Date.now(), objetivoSeg, previsto });
  }

  /** Cumplido el objetivo, los segundos se cuentan desde ahora. */
  agregar(segundos: number): void {
    const actual = this.estado();
    if (actual?.objetivoSeg != null) {
      const pasados = Math.floor((Date.now() - actual.inicioMs) / 1000);
      this.cambiar({ ...actual, objetivoSeg: Math.max(actual.objetivoSeg, pasados) + segundos });
    }
  }

  /** Termina el descanso y lo anota en su serie. */
  async cerrar(): Promise<void> {
    const actual = this.estado();
    if (actual) {
      this.cambiar(null);
      await this.anotar(actual);
    }
  }

  /** Lo cancela sin anotar nada. */
  detener(): void {
    this.cambiar(null);
  }

  private async anotar({ serieId, inicioMs, objetivoSeg }: Descanso): Promise<void> {
    try {
      await this.sesiones.anotarDescanso(
        serieId,
        segundosDescansados(inicioMs, objetivoSeg, Date.now()),
      );
      this.anotados.update((n) => n + 1);
    } catch (error) {
      console.error('No se pudo guardar el descanso', error);
    }
  }

  private cambiar(descanso: Descanso | null): void {
    clearTimeout(this.aviso);
    this.estado.set(descanso);
    this.cancelarAviso();
    if (descanso?.objetivoSeg != null) {
      const fin = descanso.inicioMs + descanso.objetivoSeg * 1000;
      this.aviso = setTimeout(() => void this.cumplir(descanso, fin), fin - Date.now());
      void this.programarAviso(descanso, fin);
    }
  }

  private async cumplir(descanso: Descanso, fin: number): Promise<void> {
    if (document.visibilityState === 'visible') {
      if (Date.now() - fin < DEMORA_MAXIMA_MS) {
        navigator.vibrate?.([300, 150, 300]);
      }
      await this.cerrar();
    } else {
      // Sin cancelar la notificación: es la que avisa.
      this.porQuitar = true;
      this.estado.set(null);
      await this.anotar(descanso);
    }
  }

  /** Se programa al empezar, para que llegue aunque Android cierre la app. */
  private async programarAviso(descanso: Descanso, fin: number): Promise<void> {
    try {
      const { descanso: activo } = await this.ajustes.avisos();
      // Mientras se leía, el descanso pudo cambiar.
      if (activo && this.estado() === descanso) {
        await this.notificaciones.programarDescanso({
          momento: new Date(fin + MARGEN_AVISO_MS),
          titulo: TEXTOS.avisos.descansoTitulo,
          texto: TEXTOS.avisos.descansoTexto,
        });
      }
    } catch (error) {
      console.error('No se pudo programar el aviso de descanso', error);
    }
  }

  private cancelarAviso(): void {
    this.notificaciones
      .cancelarDescanso()
      .catch((error) => console.error('No se pudo cancelar el aviso de descanso', error));
  }
}
