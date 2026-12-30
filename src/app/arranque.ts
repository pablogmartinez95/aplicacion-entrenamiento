import { inject, Injectable, signal } from '@angular/core';
import { fechaLocal } from './core/fecha';
import { esMayorDeEdad } from './core/perfil';
import { BaseDatos } from './data/base-datos';
import { EjerciciosRepository } from './data/ejercicios.repository';
import { PerfilRepository } from './data/perfil.repository';

export type EstadoArranque = 'cargando' | 'listo' | 'error';

/** Prepara lo necesario antes de mostrar la app. Nunca falla: informa el error en `estado`. */
@Injectable({ providedIn: 'root' })
export class Arranque {
  private readonly baseDatos = inject(BaseDatos);
  private readonly ejercicios = inject(EjerciciosRepository);
  private readonly perfiles = inject(PerfilRepository);
  readonly estado = signal<EstadoArranque>('cargando');
  /** Sin el perfil de un mayor de edad, solo se muestra el alta. */
  readonly conPerfil = signal(false);

  async iniciar(): Promise<void> {
    try {
      await this.baseDatos.abrir();
      await this.ejercicios.sincronizarCatalogo();
      const perfil = await this.perfiles.obtener();
      this.conPerfil.set(perfil !== null && esMayorDeEdad(perfil.fechaNacimiento, fechaLocal()));
      this.estado.set('listo');
    } catch (error) {
      console.error('No se pudieron preparar los datos', error);
      this.estado.set('error');
    }
  }
}
