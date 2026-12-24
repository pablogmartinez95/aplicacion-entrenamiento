import { Component, inject, OnInit, signal } from '@angular/core';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { leerPesoBarra } from '../../core/peso-barra';
import { AjustesRepository } from '../../data/ajustes.repository';
import { TEXTOS } from '../../textos';

@Component({
  selector: 'app-ajustes',
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonList,
    IonTitle,
    IonToolbar,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/hoy" />
        </ion-buttons>
        <ion-title>{{ textos.ajustes.titulo }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-list>
        <ion-item>
          <ion-input
            inputmode="decimal"
            labelPlacement="stacked"
            [label]="textos.ajustes.pesoBarra"
            [value]="pesoBarra()"
            (ionInput)="cambiar($event.detail.value)"
          />
        </ion-item>
      </ion-list>
      <div class="flex flex-col gap-3 p-4">
        <ion-button expand="block" (click)="guardar()">{{ textos.ajustes.guardar }}</ion-button>
        <p class="text-center text-sm" role="status">{{ aviso() }}</p>
      </div>
    </ion-content>
  `,
})
export class Ajustes implements OnInit {
  private readonly ajustes = inject(AjustesRepository);
  protected readonly textos = TEXTOS;
  protected readonly pesoBarra = signal('');
  protected readonly aviso = signal('');

  async ngOnInit(): Promise<void> {
    this.pesoBarra.set(String(await this.ajustes.pesoBarra()));
  }

  protected cambiar(valor: string | number | null | undefined): void {
    this.pesoBarra.set(String(valor ?? ''));
    this.aviso.set('');
  }

  protected async guardar(): Promise<void> {
    const kg = leerPesoBarra(this.pesoBarra());
    if (kg === null) {
      this.aviso.set(TEXTOS.ajustes.pesoNoValido);
      return;
    }
    try {
      await this.ajustes.guardarPesoBarra(kg);
      this.aviso.set(TEXTOS.ajustes.guardado);
    } catch (error) {
      console.error('No se pudo guardar el peso de la barra', error);
      this.aviso.set(TEXTOS.ajustes.errorGuardar);
    }
  }
}
