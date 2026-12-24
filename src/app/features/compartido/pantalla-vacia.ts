import { Component, input } from '@angular/core';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';

/** Pantalla provisional con título y una explicación de lo que habrá. */
@Component({
  selector: 'app-pantalla-vacia',
  imports: [IonContent, IonHeader, IonTitle, IonToolbar],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ titulo() }}</ion-title>
        <ng-content />
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <p class="p-6 text-center opacity-70">{{ mensaje() }}</p>
    </ion-content>
  `,
})
export class PantallaVacia {
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
}
