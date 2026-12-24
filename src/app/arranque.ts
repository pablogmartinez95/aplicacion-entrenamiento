import { inject, Injectable, signal } from '@angular/core';
import { BaseDatos } from './data/base-datos';
import { EjerciciosRepository } from './data/ejercicios.repository';

export type EstadoArranque = 'cargando' | 'listo' | 'error';

/** Prepara lo necesario antes de mostrar la app. Nunca falla: informa el error en `estado`. */
@Injectable({ providedIn: 'root' })
export class Arranque {
  private readonly baseDatos = inject(BaseDatos);
  private readonly ejercicios = inject(EjerciciosRepository);
  readonly estado = signal<EstadoArranque>('cargando');

  async iniciar(): Promise<void> {
    try {
      await this.baseDatos.abrir();
      await this.ejercicios.sincronizarCatalogo();
      this.estado.set('listo');
    } catch (error) {
      console.error('No se pudieron preparar los datos', error);
      this.estado.set('error');
    }
  }
}
