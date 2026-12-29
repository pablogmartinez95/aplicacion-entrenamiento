import { Component, input, OnInit, output, signal } from '@angular/core';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonInput } from '@ionic/angular/ion-input';
import { IonItem } from '@ionic/angular/ion-item';
import { IonList } from '@ionic/angular/ion-list';
import { IonSelect } from '@ionic/angular/ion-select';
import { IonSelectOption } from '@ionic/angular/ion-select-option';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToggle } from '@ionic/angular/ion-toggle';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import {
  EjercicioPlanificado,
  ErrorEjercicioPlanificado,
  EscalaEsfuerzo,
  Rango,
  validarPlanificado,
} from '../../core/plan';
import { Progresion } from '../../core/sugerencia';
import { TEXTOS } from '../../textos';
import { aNumero } from '../compartido/numeros';

type Medida = 'repeticiones' | 'tiempo';
type Campo =
  | 'series'
  | 'minimo'
  | 'maximo'
  | 'esfuerzoMinimo'
  | 'esfuerzoMaximo'
  | 'descansoMinimo'
  | 'descansoMaximo'
  | 'incremento';

/** Con uno solo de los dos valores, el rango es ese número; sin ninguno, no hay rango. */
function aRango(minimo: string, maximo: string): Rango | null {
  const [a, b] = [minimo.trim(), maximo.trim()];
  return a === '' && b === '' ? null : [aNumero(a || b), aNumero(b || a)];
}

/** Lo que se pide de un ejercicio dentro de una rutina. */
@Component({
  selector: 'app-formulario-planificado',
  imports: [
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonList,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToggle,
    IonToolbar,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar.emit()">{{ textos.cancelar }}</ion-button>
        </ion-buttons>
        <ion-title>{{ nombre() }}</ion-title>
        <ion-buttons slot="end">
          <ion-button [strong]="true" (click)="aceptar()">{{ textos.aceptar }}</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (error(); as clave) {
        <p class="px-4 pt-3 text-sm text-(--ion-color-danger)" role="alert">
          {{ textos.errores[clave] }}
        </p>
      }
      <ion-list>
        <ion-item>
          <ion-input
            type="number"
            inputmode="numeric"
            labelPlacement="stacked"
            [label]="textos.series"
            [value]="campos().series"
            (ionInput)="escribir('series', $event.detail.value)"
          />
        </ion-item>
        <ion-item>
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [label]="textos.medida"
            [value]="medida()"
            (ionChange)="medida.set($event.detail.value)"
          >
            <ion-select-option value="repeticiones">{{ textos.repeticiones }}</ion-select-option>
            <ion-select-option value="tiempo">{{ textos.tiempo }}</ion-select-option>
          </ion-select>
        </ion-item>
        <ion-item>
          <ion-input
            type="number"
            inputmode="numeric"
            labelPlacement="stacked"
            [label]="medida() === 'tiempo' ? textos.segundosMinimos : textos.repeticionesMinimas"
            [value]="campos().minimo"
            (ionInput)="escribir('minimo', $event.detail.value)"
          />
        </ion-item>
        <ion-item>
          <ion-input
            type="number"
            inputmode="numeric"
            labelPlacement="stacked"
            [label]="textos.maximo"
            [value]="campos().maximo"
            (ionInput)="escribir('maximo', $event.detail.value)"
          />
        </ion-item>
        <ion-item>
          <ion-toggle [checked]="porLado()" (ionChange)="porLado.set($event.detail.checked)">
            {{ textos.porLado }}
          </ion-toggle>
        </ion-item>
        <ion-item>
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [label]="textos.esfuerzo"
            [value]="escala()"
            (ionChange)="escala.set($event.detail.value)"
          >
            <ion-select-option [value]="null">{{ textos.sinIndicar }}</ion-select-option>
            <ion-select-option value="rir">RIR</ion-select-option>
            <ion-select-option value="rpe">RPE</ion-select-option>
          </ion-select>
        </ion-item>
        @if (escala()) {
          <ion-item>
            <ion-input
              type="number"
              inputmode="decimal"
              labelPlacement="stacked"
              [label]="textos.minimo"
              [value]="campos().esfuerzoMinimo"
              (ionInput)="escribir('esfuerzoMinimo', $event.detail.value)"
            />
          </ion-item>
          <ion-item>
            <ion-input
              type="number"
              inputmode="decimal"
              labelPlacement="stacked"
              [label]="textos.maximo"
              [value]="campos().esfuerzoMaximo"
              (ionInput)="escribir('esfuerzoMaximo', $event.detail.value)"
            />
          </ion-item>
        }
        <ion-item>
          <ion-input
            type="number"
            inputmode="numeric"
            labelPlacement="stacked"
            [label]="textos.descansoMinimo"
            [value]="campos().descansoMinimo"
            (ionInput)="escribir('descansoMinimo', $event.detail.value)"
          />
        </ion-item>
        <ion-item>
          <ion-input
            type="number"
            inputmode="numeric"
            labelPlacement="stacked"
            [label]="textos.descansoMaximo"
            [value]="campos().descansoMaximo"
            (ionInput)="escribir('descansoMaximo', $event.detail.value)"
          />
        </ion-item>
        <ion-item>
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [label]="textos.progresion"
            [value]="progresion()"
            (ionChange)="progresion.set($event.detail.value)"
          >
            <ion-select-option [value]="null">{{ textos.laDelPlan }}</ion-select-option>
            @for (tipo of tiposProgresion; track tipo) {
              <ion-select-option [value]="tipo">{{ progresiones[tipo] }}</ion-select-option>
            }
          </ion-select>
        </ion-item>
        @if (progresion() === 'semanal') {
          <ion-item>
            <ion-input
              type="number"
              inputmode="decimal"
              labelPlacement="stacked"
              [label]="textoIncremento"
              [value]="campos().incremento"
              (ionInput)="escribir('incremento', $event.detail.value)"
            />
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class FormularioPlanificado implements OnInit {
  readonly inicial = input.required<EjercicioPlanificado>();
  readonly nombre = input.required<string>();
  readonly aceptado = output<EjercicioPlanificado>();
  readonly cerrar = output<void>();

  protected readonly textos = TEXTOS.planificado;
  protected readonly textoIncremento = TEXTOS.plan.incremento;
  protected readonly progresiones = TEXTOS.progresiones;
  protected readonly tiposProgresion = Object.keys(TEXTOS.progresiones) as Progresion['tipo'][];

  protected readonly campos = signal<Record<Campo, string>>({
    series: '',
    minimo: '',
    maximo: '',
    esfuerzoMinimo: '',
    esfuerzoMaximo: '',
    descansoMinimo: '',
    descansoMaximo: '',
    incremento: '',
  });
  protected readonly medida = signal<Medida>('repeticiones');
  protected readonly porLado = signal(false);
  protected readonly escala = signal<EscalaEsfuerzo | null>(null);
  protected readonly progresion = signal<Progresion['tipo'] | null>(null);
  protected readonly error = signal<ErrorEjercicioPlanificado | null>(null);

  ngOnInit(): void {
    const e = this.inicial();
    const [minimo, maximo] = e.repeticiones ?? e.duracionSeg ?? [null, null];
    const texto = (n: number | null | undefined) => (n == null ? '' : String(n));
    this.campos.set({
      series: texto(e.series),
      minimo: texto(minimo),
      maximo: texto(maximo),
      esfuerzoMinimo: texto(e.esfuerzo?.rango[0]),
      esfuerzoMaximo: texto(e.esfuerzo?.rango[1]),
      descansoMinimo: texto(e.descansoSeg?.[0]),
      descansoMaximo: texto(e.descansoSeg?.[1]),
      incremento: texto(e.progresion?.tipo === 'semanal' ? e.progresion.incrementoKg : null),
    });
    this.medida.set(e.duracionSeg ? 'tiempo' : 'repeticiones');
    this.porLado.set(e.porLado);
    this.escala.set(e.esfuerzo?.escala ?? null);
    this.progresion.set(e.progresion?.tipo ?? null);
  }

  protected escribir(campo: Campo, valor: string | number | null | undefined): void {
    this.campos.update((campos) => ({ ...campos, [campo]: String(valor ?? '') }));
    this.error.set(null);
  }

  protected aceptar(): void {
    const c = this.campos();
    const objetivo = aRango(c.minimo, c.maximo) ?? [NaN, NaN];
    const escala = this.escala();
    const tipo = this.progresion();
    const planificado: EjercicioPlanificado = {
      ejercicioId: this.inicial().ejercicioId,
      series: aNumero(c.series),
      repeticiones: this.medida() === 'repeticiones' ? objetivo : null,
      duracionSeg: this.medida() === 'tiempo' ? objetivo : null,
      porLado: this.porLado(),
      esfuerzo: escala && {
        escala,
        rango: aRango(c.esfuerzoMinimo, c.esfuerzoMaximo) ?? [NaN, NaN],
      },
      descansoSeg: aRango(c.descansoMinimo, c.descansoMaximo),
      progresion:
        tipo === null
          ? null
          : tipo === 'semanal'
            ? { tipo, incrementoKg: aNumero(c.incremento) }
            : { tipo },
    };
    const invalido = validarPlanificado(planificado);
    if (invalido) {
      this.error.set(invalido);
    } else {
      this.aceptado.emit(planificado);
    }
  }
}
