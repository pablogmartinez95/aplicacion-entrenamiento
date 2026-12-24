import { Component, inject } from '@angular/core';
import { IonApp, IonButton, IonContent, IonRouterOutlet } from '@ionic/angular';
import { Arranque } from './arranque';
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
  }

  protected reintentar(): void {
    window.location.reload();
  }
}
