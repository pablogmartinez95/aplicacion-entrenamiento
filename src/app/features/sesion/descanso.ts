import { inject, Injectable, signal } from '@angular/core';
import { segundosDescansados } from '../../core/descanso';
import { Rango } from '../../core/plan';
import { SesionesRepository } from '../../data/sesiones.repository';

export interface Descanso {
  sesionId: string;
  /** La serie que se acaba de anotar. */
  serieId: string;
  inicioMs: number;
  /** El mínimo previsto, más lo que se haya agregado; `null` si el plan no lo indica. */
  objetivoSeg: number | null;
  previsto: Rango | null;
}

/** El descanso en curso. Sigue corriendo al salir de la pantalla de la sesión. */
@Injectable({ providedIn: 'root' })
export class TemporizadorDescanso {
  private readonly sesiones = inject(SesionesRepository);
  private readonly estado = signal<Descanso | null>(null);
  private readonly anotados = signal(0);
  private aviso: ReturnType<typeof setTimeout> | undefined;

  readonly actual = this.estado.asReadonly();
  /** Cambia cada vez que un descanso queda guardado en su serie. */
  readonly guardados = this.anotados.asReadonly();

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
    if (!actual) {
      return;
    }
    const { serieId, inicioMs, objetivoSeg } = actual;
    this.cambiar(null);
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

  /** Lo cancela sin anotar nada. */
  detener(): void {
    this.cambiar(null);
  }

  private cambiar(descanso: Descanso | null): void {
    clearTimeout(this.aviso);
    this.estado.set(descanso);
    if (descanso?.objetivoSeg != null) {
      const faltanMs = descanso.inicioMs + descanso.objetivoSeg * 1000 - Date.now();
      this.aviso = setTimeout(() => {
        navigator.vibrate?.([300, 150, 300]);
        void this.cerrar();
      }, faltanMs);
    }
  }
}
