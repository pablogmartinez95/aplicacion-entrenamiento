import { Component, inject } from '@angular/core';
import { IonApp } from '@ionic/angular/ion-app';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonRouterOutlet } from '@ionic/angular/ion-router-outlet';
import { Arranque } from './arranque';
import { Recordatorios } from './features/avisos/recordatorios';
import { escucharBotonAtras } from './platform/boton-atras';
import { TEXTOS } from './textos';

@Component({
  imports: [IonApp, IonButton, IonContent, IonRouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly arranque = inject(Arranque);
  protected readonly textos = TEXTOS;

  constructor() {
    escucharBotonAtras();
    // Se crea aquí para que mantenga los avisos mientras la app esté abierta.
    inject(Recordatorios);
  }

  protected reintentar(): void {
    window.location.reload();
  }
}
