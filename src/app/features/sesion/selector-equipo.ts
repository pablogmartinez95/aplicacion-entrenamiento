import { Component, inject, output, signal } from '@angular/core';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonInput } from '@ionic/angular/ion-input';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { Equipo, SesionesRepository } from '../../data/sesiones.repository';
import { TEXTOS } from '../../textos';

/** Contenido de un modal para elegir o crear la etiqueta de una máquina o barra. */
@Component({
  selector: 'app-selector-equipo',
  imports: [
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonTitle,
    IonToolbar,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar.emit()">{{ textos.cancelar }}</ion-button>
        </ion-buttons>
        <ion-title>{{ textos.equipo }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (error(); as mensaje) {
        <p class="px-4 pt-3 text-sm text-(--ion-color-danger)" role="alert">{{ mensaje }}</p>
      }
      <ion-list>
        <ion-item button (click)="elegido.emit(null)">
          <ion-label>{{ textos.sinEquipo }}</ion-label>
        </ion-item>
        @for (equipo of equipos(); track equipo.id) {
          <ion-item button (click)="elegido.emit(equipo.id)">
            <ion-label class="ion-text-wrap">{{ equipo.nombre }}</ion-label>
          </ion-item>
        }
        <ion-item>
          <ion-input
            labelPlacement="stacked"
            autocapitalize="sentences"
            [label]="textos.nuevoEquipo"
            [maxlength]="40"
            [value]="nombre()"
            (ionInput)="nombre.set($event.detail.value ?? '')"
            (keyup.enter)="crear()"
          />
          <ion-button slot="end" [disabled]="!nombre().trim() || ocupado()" (click)="crear()">
            {{ textos.agregarEquipo }}
          </ion-button>
        </ion-item>
      </ion-list>
    </ion-content>
  `,
})
export class SelectorEquipo {
  private readonly sesiones = inject(SesionesRepository);
  protected readonly textos = TEXTOS.sesion;

  readonly elegido = output<string | null>();
  readonly cerrar = output<void>();

  protected readonly equipos = signal<Equipo[]>([]);
  protected readonly nombre = signal('');
  protected readonly ocupado = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.sesiones.equipos().then(
      (equipos) => this.equipos.set(equipos),
      (error) => this.fallar(error, this.textos.errorCarga),
    );
  }

  protected async crear(): Promise<void> {
    if (!this.nombre().trim() || this.ocupado()) {
      return;
    }
    this.ocupado.set(true);
    try {
      this.elegido.emit(await this.sesiones.crearEquipo(this.nombre()));
    } catch (error) {
      this.fallar(error, this.textos.errorGuardar);
    } finally {
      this.ocupado.set(false);
    }
  }

  private fallar(error: unknown, mensaje: string): void {
    console.error(mensaje, error);
    this.error.set(mensaje);
  }
}
