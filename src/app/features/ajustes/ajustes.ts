import { Component } from '@angular/core';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { TEXTOS } from '../../textos';
import { PantallaVacia } from '../compartido/pantalla-vacia';

@Component({
  selector: 'app-ajustes',
  imports: [PantallaVacia, IonBackButton, IonButtons],
  template: `
    <app-pantalla-vacia [titulo]="textos.ajustes.titulo" [mensaje]="textos.ajustes.vacio">
      <ion-buttons slot="start">
        <ion-back-button defaultHref="/tabs/hoy" />
      </ion-buttons>
    </app-pantalla-vacia>
  `,
})
export class Ajustes {
  protected readonly textos = TEXTOS;
}
