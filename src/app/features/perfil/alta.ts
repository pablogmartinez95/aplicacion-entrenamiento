import { Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { NavController } from '@ionic/angular/nav-controller';
import { Arranque } from '../../arranque';
import { fechaLocal } from '../../core/fecha';
import { ErrorPerfil, perfilVacio, validarPerfil } from '../../core/perfil';
import { PerfilRepository } from '../../data/perfil.repository';
import { interceptarAtras } from '../../platform/boton-atras';
import { TEXTOS } from '../../textos';
import { aCampos, aPerfil, Campos, numeroOpcional, PASO_DE_ERROR, PASOS } from './campos';
import { CamposPerfil } from './campos-perfil';

/** El perfil por pasos la primera vez. No se guarda nada hasta terminar. */
@Component({
  selector: 'app-alta',
  imports: [CamposPerfil, IonButton, IonContent, IonHeader, IonTitle, IonToolbar],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ textos.titulo }}</ion-title>
        <span slot="end" class="pr-4 text-sm opacity-70">{{ textos.paso(paso() + 1, total) }}</span>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (paso() === 0) {
        <p class="px-4 pt-4 text-sm opacity-70">{{ textos.explicacion }}</p>
      }
      <app-campos-perfil
        [paso]="paso()"
        [campos]="campos()"
        [conPeso]="true"
        (cambiado)="cambiar($event)"
      />
      @if (error(); as clave) {
        <p class="px-4 text-sm text-(--ion-color-danger)" role="alert">
          {{ textosPerfil.errores[clave] }}
        </p>
      }
      <div class="flex gap-2 p-4">
        @if (paso() > 0) {
          <ion-button class="grow" fill="outline" [disabled]="ocupado()" (click)="atras()">
            {{ textos.atras }}
          </ion-button>
        }
        <ion-button class="grow" [disabled]="ocupado()" (click)="siguiente()">
          {{ paso() === total - 1 ? textos.terminar : textos.siguiente }}
        </ion-button>
      </div>
    </ion-content>
  `,
})
export class Alta {
  private readonly perfiles = inject(PerfilRepository);
  private readonly arranque = inject(Arranque);
  private readonly navegacion = inject(NavController);
  private readonly contenido = viewChild(IonContent);
  protected readonly textos = TEXTOS.alta;
  protected readonly textosPerfil = TEXTOS.perfil;
  protected readonly total = PASOS;

  protected readonly paso = signal(0);
  protected readonly campos = signal<Campos>(aCampos(perfilVacio()));
  protected readonly error = signal<ErrorPerfil | 'guardar' | null>(null);
  protected readonly ocupado = signal(false);

  constructor() {
    // El botón "atrás" de Android vuelve al paso anterior en vez de salir de la app.
    inject(DestroyRef).onDestroy(
      interceptarAtras(() => {
        if (this.paso() === 0 || this.arranque.conPerfil()) {
          return false;
        }
        this.atras();
        return true;
      }),
    );
  }

  protected cambiar(cambios: Partial<Campos>): void {
    this.campos.update((c) => ({ ...c, ...cambios }));
    this.error.set(null);
  }

  protected atras(): void {
    this.ir(this.paso() - 1);
  }

  protected async siguiente(): Promise<void> {
    if (this.ocupado()) {
      return;
    }
    const campos = this.campos();
    const perfil = aPerfil(campos);
    const peso = numeroOpcional(campos.peso);
    const hoy = fechaLocal();
    const invalido = validarPerfil(perfil, hoy, peso);
    // Los pasos siguientes todavía no se completaron.
    if (invalido && PASO_DE_ERROR[invalido] <= this.paso()) {
      this.ir(PASO_DE_ERROR[invalido]);
      this.error.set(invalido);
      return;
    }
    if (this.paso() < PASOS - 1) {
      this.ir(this.paso() + 1);
      return;
    }
    this.ocupado.set(true);
    try {
      await this.perfiles.guardar(perfil, peso === null ? undefined : { fecha: hoy, kg: peso });
      this.arranque.conPerfil.set(true);
      await this.navegacion.navigateRoot('/tabs/hoy', { replaceUrl: true });
    } catch (error) {
      console.error('No se pudo guardar el perfil', error);
      this.error.set('guardar');
      this.ocupado.set(false);
    }
  }

  private ir(paso: number): void {
    this.paso.set(paso);
    this.error.set(null);
    void this.contenido()?.scrollToTop();
  }
}
