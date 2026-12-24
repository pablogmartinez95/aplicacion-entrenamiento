import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonButtons, IonIcon, IonRouterLink } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { settingsOutline } from 'ionicons/icons';
import { TEXTOS } from '../../textos';
import { PantallaVacia } from '../compartido/pantalla-vacia';

@Component({
  selector: 'app-hoy',
  imports: [PantallaVacia, RouterLink, IonRouterLink, IonButton, IonButtons, IonIcon],
  template: `
    <app-pantalla-vacia [titulo]="textos.hoy.titulo" [mensaje]="textos.hoy.vacio">
      <ion-buttons slot="end">
        <ion-button routerLink="/ajustes" [attr.aria-label]="textos.ajustes.titulo">
          <ion-icon slot="icon-only" name="settings-outline" />
        </ion-button>
      </ion-buttons>
    </app-pantalla-vacia>
  `,
})
export class Hoy {
  protected readonly textos = TEXTOS;

  constructor() {
    addIcons({ settingsOutline });
  }
}
