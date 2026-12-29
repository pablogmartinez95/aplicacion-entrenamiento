import { Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBadge } from '@ionic/angular/ion-badge';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonFab } from '@ionic/angular/ion-fab';
import { IonFabButton } from '@ionic/angular/ion-fab-button';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonRouterLink } from '@ionic/angular/ion-router-link';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';
import { PlanesRepository, ResumenPlan } from '../../data/planes.repository';
import { TEXTOS } from '../../textos';

@Component({
  selector: 'app-plan',
  imports: [
    IonBadge,
    IonButton,
    IonButtons,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonRouterLink,
    IonTitle,
    IonToolbar,
    RouterLink,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ textos.titulo }}</ion-title>
        <ion-buttons slot="end">
          <ion-button routerLink="/plan/importar">{{ textos.importar }}</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textos.reintentar }}</ion-button>
        </div>
      } @else if (planes() !== null) {
        <ion-list class="pb-20">
          @for (plan of planes(); track plan.id) {
            <ion-item button [routerLink]="['/plan', plan.id]">
              <ion-label class="ion-text-wrap">{{ plan.nombre }}</ion-label>
              @if (plan.activo) {
                <ion-badge slot="end">{{ textos.activo }}</ion-badge>
              }
            </ion-item>
          } @empty {
            <p class="p-6 text-center opacity-70">{{ textos.vacio }}</p>
          }
        </ion-list>
      }

      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button routerLink="/plan/nuevo" [attr.aria-label]="textos.nuevo">
          <ion-icon name="add" />
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  `,
})
export class Plan {
  private readonly repositorio = inject(PlanesRepository);
  protected readonly textos = TEXTOS.plan;
  protected readonly planes = signal<ResumenPlan[] | null>(null);
  protected readonly errorCarga = signal(false);

  constructor() {
    addIcons({ add });
    // Ionic mantiene viva la pestaña: se vuelve a leer con cada cambio.
    effect(() => {
      this.repositorio.cambios();
      untracked(() => void this.cargar());
    });
  }

  protected async cargar(): Promise<void> {
    try {
      this.planes.set(await this.repositorio.listar());
      this.errorCarga.set(false);
    } catch (error) {
      console.error('No se pudieron cargar los planes', error);
      this.errorCarga.set(true);
    }
  }
}
