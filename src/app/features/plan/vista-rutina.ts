import { Component, input } from '@angular/core';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonListHeader } from '@ionic/angular/ion-list-header';
import { Ejercicio } from '../../core/ejercicio';
import { Rutina } from '../../core/plan';
import { TEXTOS } from '../../textos';
import { resumenPlanificado } from './formato';

/** Una rutina en solo lectura. */
@Component({
  selector: 'app-vista-rutina',
  imports: [IonItem, IonLabel, IonList, IonListHeader],
  template: `
    <ion-list>
      <ion-list-header>
        <ion-label class="font-bold">{{ rutina().nombre }} · {{ dias[rutina().dia] }}</ion-label>
      </ion-list-header>
      @for (e of rutina().ejercicios; track $index) {
        <ion-item>
          <ion-label class="ion-text-wrap">
            <h2>{{ ejercicios().get(e.ejercicioId)?.nombre ?? e.ejercicioId }}</h2>
            <p>{{ resumen(e) }}</p>
          </ion-label>
        </ion-item>
      } @empty {
        <p class="px-4 opacity-70">{{ textos.sinEjercicios }}</p>
      }
    </ion-list>
  `,
})
export class VistaRutina {
  readonly rutina = input.required<Rutina>();
  /** Todos los ejercicios por id, también los eliminados. */
  readonly ejercicios = input.required<ReadonlyMap<string, Ejercicio>>();
  protected readonly textos = TEXTOS.plan;
  protected readonly dias = TEXTOS.dias;
  protected readonly resumen = resumenPlanificado;
}
