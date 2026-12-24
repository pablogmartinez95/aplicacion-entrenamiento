import { Component } from '@angular/core';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonTabBar } from '@ionic/angular/ion-tab-bar';
import { IonTabButton } from '@ionic/angular/ion-tab-button';
import { IonTabs } from '@ionic/angular/ion-tabs';
import { addIcons } from 'ionicons';
import { barbellOutline, clipboardOutline, todayOutline, trendingUpOutline } from 'ionicons/icons';
import { TEXTOS } from '../../textos';

@Component({
  selector: 'app-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="hoy">
          <ion-icon name="today-outline" />
          <ion-label>{{ textos.hoy.titulo }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="plan">
          <ion-icon name="clipboard-outline" />
          <ion-label>{{ textos.plan.titulo }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="ejercicios">
          <ion-icon name="barbell-outline" />
          <ion-label>{{ textos.ejercicios.titulo }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="progreso">
          <ion-icon name="trending-up-outline" />
          <ion-label>{{ textos.progreso.titulo }}</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
})
export class Tabs {
  protected readonly textos = TEXTOS;

  constructor() {
    addIcons({ todayOutline, clipboardOutline, barbellOutline, trendingUpOutline });
  }
}
