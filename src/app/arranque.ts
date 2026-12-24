import { inject, Injectable, signal } from '@angular/core';
import { BaseDatos } from './data/base-datos';

export type EstadoArranque = 'cargando' | 'listo' | 'error';

/** Prepara lo necesario antes de mostrar la app. Nunca falla: informa el error en `estado`. */
@Injectable({ providedIn: 'root' })
export class Arranque {
  private readonly baseDatos = inject(BaseDatos);
  readonly estado = signal<EstadoArranque>('cargando');

  async iniciar(): Promise<void> {
    try {
      await this.baseDatos.abrir();
      this.estado.set('listo');
    } catch (error) {
      console.error('No se pudo abrir la base de datos', error);
      this.estado.set('error');
    }
  }
}
