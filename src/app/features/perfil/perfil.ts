import { Component, inject, signal } from '@angular/core';
import { IonAlert } from '@ionic/angular/ion-alert';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { NavController } from '@ionic/angular/nav-controller';
import { fechaLocal } from '../../core/fecha';
import { ErrorPerfil, perfilVacio, validarPerfil } from '../../core/perfil';
import { PerfilRepository } from '../../data/perfil.repository';
import { TEXTOS } from '../../textos';
import { aCampos, aPerfil, Campos, PASOS } from './campos';
import { CamposPerfil } from './campos-perfil';

/** Ver y corregir el perfil. */
@Component({
  selector: 'app-perfil',
  imports: [
    CamposPerfil,
    IonAlert,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/ajustes" />
        </ion-buttons>
        <ion-title>{{ textos.titulo }}</ion-title>
        <ion-buttons slot="end">
          <ion-button [strong]="true" [disabled]="ocupado() || !campos()" (click)="guardar()">
            {{ textos.guardar }}
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textos.reintentar }}</ion-button>
        </div>
      } @else if (campos(); as actual) {
        @for (paso of pasos; track paso) {
          <app-campos-perfil [paso]="paso" [campos]="actual" (cambiado)="cambiar($event)" />
        }
      }

      <ion-alert
        [isOpen]="preguntando()"
        [header]="textos.descartarTitulo"
        [message]="textos.descartarDetalle"
        [buttons]="botonesSalida"
        (didDismiss)="responder($event.detail.role === 'destructive')"
      />
    </ion-content>

    @if (error(); as clave) {
      <p class="p-3 text-center text-sm text-(--ion-color-danger)" role="alert">
        {{ textos.errores[clave] }}
      </p>
    }
  `,
})
export class PantallaPerfil {
  private readonly perfiles = inject(PerfilRepository);
  private readonly navegacion = inject(NavController);
  protected readonly textos = TEXTOS.perfil;
  protected readonly pasos = Array.from({ length: PASOS }, (_, i) => i);

  /** `null` mientras carga o si no se pudo: así no se pisa lo guardado. */
  protected readonly campos = signal<Campos | null>(null);
  private original = '';
  protected readonly errorCarga = signal(false);
  protected readonly error = signal<ErrorPerfil | 'guardar' | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly preguntando = signal(false);
  private respuesta?: (salir: boolean) => void;

  protected readonly botonesSalida = [
    { text: TEXTOS.perfil.seguir, role: 'cancel' },
    { text: TEXTOS.perfil.descartar, role: 'destructive' },
  ];

  constructor() {
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    this.errorCarga.set(false);
    try {
      const campos = aCampos((await this.perfiles.obtener()) ?? perfilVacio());
      this.original = JSON.stringify(campos);
      this.campos.set(campos);
    } catch (error) {
      console.error('No se pudo cargar el perfil', error);
      this.errorCarga.set(true);
    }
  }

  protected cambiar(cambios: Partial<Campos>): void {
    this.campos.update((c) => c && { ...c, ...cambios });
    this.error.set(null);
  }

  /** Lo usa la ruta: con cambios sin guardar, pregunta antes de salir. */
  puedeSalir(): boolean | Promise<boolean> {
    const campos = this.campos();
    if (!campos || JSON.stringify(campos) === this.original) {
      return true;
    }
    this.respuesta?.(false);
    this.preguntando.set(true);
    return new Promise((resolver) => (this.respuesta = resolver));
  }

  protected responder(salir: boolean): void {
    this.preguntando.set(false);
    this.respuesta?.(salir);
    this.respuesta = undefined;
  }

  protected async guardar(): Promise<void> {
    const campos = this.campos();
    if (!campos || this.ocupado()) {
      return;
    }
    const perfil = aPerfil(campos);
    const invalido = validarPerfil(perfil, fechaLocal());
    if (invalido) {
      this.error.set(invalido);
      return;
    }
    this.ocupado.set(true);
    try {
      await this.perfiles.guardar(perfil);
      this.original = JSON.stringify(campos);
      await this.navegacion.navigateBack('/ajustes');
    } catch (error) {
      console.error('No se pudo guardar el perfil', error);
      this.error.set('guardar');
    } finally {
      this.ocupado.set(false);
    }
  }
}
