import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonFooter } from '@ionic/angular/ion-footer';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { reloj, segundosEnPantalla } from '../../core/descanso';
import { duracionHasta } from '../../core/sesion';
import { TEXTOS } from '../../textos';
import { TemporizadorDescanso } from './descanso';

/** Al pie de la sesión: el tiempo que lleva o, tras anotar una serie, el descanso. */
@Component({
  selector: 'app-barra-descanso',
  imports: [IonButton, IonButtons, IonFooter, IonToolbar],
  template: `
    <ion-footer>
      <ion-toolbar [color]="vista().descansando ? 'primary' : undefined">
        <div class="px-4">
          <p class="text-sm opacity-70">{{ vista().titulo }}</p>
          <p class="text-2xl font-bold tabular-nums" role="timer">{{ vista().tiempo }}</p>
        </div>
        @if (vista().descansando) {
          <ion-buttons slot="end">
            @if (vista().conObjetivo) {
              <ion-button (click)="temporizador.agregar(15)">{{ textos.sumar }}</ion-button>
            }
            <ion-button (click)="temporizador.cerrar()">{{ textos.cerrar }}</ion-button>
          </ion-buttons>
        }
      </ion-toolbar>
    </ion-footer>
  `,
})
export class BarraDescanso {
  readonly sesionId = input.required<string>();
  /** Cuándo empezó la sesión, en formato ISO. */
  readonly inicio = input.required<string>();

  protected readonly temporizador = inject(TemporizadorDescanso);
  protected readonly textos = TEXTOS.descanso;
  private readonly ahora = signal(Date.now());

  protected readonly vista = computed(() => {
    const descanso = this.temporizador.actual();
    if (descanso?.sesionId !== this.sesionId()) {
      return {
        descansando: false,
        conObjetivo: false,
        titulo: this.textos.sesion,
        tiempo: reloj(duracionHasta(this.inicio(), new Date(this.ahora()))),
      };
    }
    const { inicioMs, objetivoSeg, previsto } = descanso;
    const rango = previsto && [...new Set(previsto)].join('–');
    return {
      descansando: true,
      conObjetivo: objetivoSeg !== null,
      titulo: rango ? this.textos.previsto(rango) : this.textos.titulo,
      // Recién iniciado, `ahora` puede ir atrasado; la cuenta no pasa del objetivo.
      tiempo: reloj(segundosEnPantalla(inicioMs, objetivoSeg, this.ahora())),
    };
  });

  constructor() {
    const intervalo = setInterval(() => this.ahora.set(Date.now()), 250);
    inject(DestroyRef).onDestroy(() => clearInterval(intervalo));
  }
}
