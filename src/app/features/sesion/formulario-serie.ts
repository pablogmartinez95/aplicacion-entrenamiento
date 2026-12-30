import { Component, input, OnInit, output, signal } from '@angular/core';
import { IonAlert } from '@ionic/angular/ion-alert';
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
import { leerKg, mostrarCarga } from '../../core/carga';
import { EscalaEsfuerzo } from '../../core/plan';
import { Esfuerzo, Serie, TipoEjercicio, TipoSerie } from '../../core/serie';
import { ErrorSerie, Medida, SerieInicial, validarSerie } from '../../core/sesion';
import { TEXTOS } from '../../textos';
import { aCampo, aNumero } from '../compartido/numeros';

type Campo = 'kg' | 'repeticiones' | 'duracion' | 'distancia' | 'nota';
type Carga = 'corporal' | 'lastre' | 'asistencia';

const RIR = [0, 1, 2, 'mas-de-2'] as const;
const RPE = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

function cargaDe(kg: number | null): Carga {
  return !kg ? 'corporal' : kg > 0 ? 'lastre' : 'asistencia';
}

function aCampoKg(kg: number): string {
  return String(kg).replace('.', ',');
}

/** Una serie nueva, o la corrección de una anotada. */
@Component({
  selector: 'app-formulario-serie',
  imports: [
    IonAlert,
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
        <ion-title>{{ editando() ? textos.editarSerie : textos.nuevaSerie }}</ion-title>
        <ion-buttons slot="end">
          <ion-button [strong]="true" (click)="aceptar()">{{ textos.guardar }}</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="px-4 pt-3">
        <h2 class="font-bold">{{ nombre() }}</h2>
        @if (objetivo(); as previsto) {
          <p class="text-sm opacity-70">{{ textos.objetivo }}: {{ previsto }}</p>
        }
        @if (referencia(); as anterior) {
          <p class="text-sm opacity-70">{{ textos.anterior(anterior) }}</p>
        }
        @if (kgSugeridos() !== null) {
          <ion-button
            class="ion-no-margin mt-2"
            size="small"
            fill="outline"
            (click)="usarSugeridos()"
          >
            {{ textos.usar(textoSugeridos()) }}
          </ion-button>
        }
      </div>
      @if (error() ?? errorGuardar(); as mensaje) {
        <p class="px-4 pt-3 text-sm text-(--ion-color-danger)" role="alert">{{ mensaje }}</p>
      }
      <ion-list>
        @if (tipoEjercicio() === 'corporal') {
          <ion-item>
            <ion-select
              interface="action-sheet"
              [cancelText]="textos.cancelar"
              [label]="textos.conPeso"
              [value]="carga()"
              (ionChange)="carga.set($event.detail.value)"
            >
              <ion-select-option value="corporal">{{ textos.soloCorporal }}</ion-select-option>
              <ion-select-option value="lastre">{{ textos.lastre }}</ion-select-option>
              <ion-select-option value="asistencia">{{ textos.asistencia }}</ion-select-option>
            </ion-select>
          </ion-item>
        }
        @if (pideKg()) {
          <ion-item>
            <ion-input
              inputmode="decimal"
              labelPlacement="stacked"
              [label]="tipoEjercicio() === 'corporal' ? textos.kgExtra : textos.kg"
              [value]="campos().kg"
              (ionInput)="escribir('kg', $event.detail.value)"
            />
          </ion-item>
        }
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
          @if (medida() === 'tiempo') {
            <ion-input
              type="number"
              inputmode="decimal"
              labelPlacement="stacked"
              [label]="cardio() ? textos.minutos : textos.segundos"
              [value]="campos().duracion"
              (ionInput)="escribir('duracion', $event.detail.value)"
            />
          } @else {
            <ion-input
              type="number"
              inputmode="numeric"
              labelPlacement="stacked"
              [label]="textos.repeticiones"
              [value]="campos().repeticiones"
              (ionInput)="escribir('repeticiones', $event.detail.value)"
            />
          }
        </ion-item>
        @if (cardio()) {
          <ion-item>
            <ion-input
              type="number"
              inputmode="decimal"
              labelPlacement="stacked"
              [label]="textos.distancia"
              [value]="campos().distancia"
              (ionInput)="escribir('distancia', $event.detail.value)"
            />
          </ion-item>
        } @else {
          <ion-item>
            <ion-toggle [checked]="porLado()" (ionChange)="porLado.set($event.detail.checked)">
              {{ textos.porLado }}
            </ion-toggle>
          </ion-item>
        }
        <ion-item>
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [label]="textos.esfuerzo"
            [value]="escala()"
            (ionChange)="elegirEscala($event.detail.value)"
          >
            <ion-select-option [value]="null">{{ textos.sinIndicar }}</ion-select-option>
            <ion-select-option value="rir">RIR</ion-select-option>
            <ion-select-option value="rpe">RPE</ion-select-option>
          </ion-select>
        </ion-item>
        @if (escala(); as actual) {
          <ion-item>
            <ion-select
              interface="action-sheet"
              [cancelText]="textos.cancelar"
              [label]="actual.toUpperCase()"
              [value]="valor()"
              (ionChange)="valor.set($event.detail.value)"
            >
              <ion-select-option [value]="null">{{ textos.sinIndicar }}</ion-select-option>
              @if (actual === 'rir') {
                @for (opcion of rir; track opcion) {
                  <ion-select-option [value]="opcion">
                    {{ opcion === 'mas-de-2' ? textos.masDeDos : opcion }}
                  </ion-select-option>
                }
              } @else {
                @for (opcion of rpe; track opcion) {
                  <ion-select-option [value]="opcion">
                    {{ opcion.toLocaleString('es') }}
                  </ion-select-option>
                }
              }
            </ion-select>
          </ion-item>
        }
        <ion-item>
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [label]="textos.tipoSerie"
            [value]="tipo()"
            (ionChange)="tipo.set($event.detail.value)"
          >
            @for (opcion of tipos; track opcion) {
              <ion-select-option [value]="opcion">{{
                textos.tiposSerie[opcion]
              }}</ion-select-option>
            }
          </ion-select>
        </ion-item>
        <ion-item>
          <ion-input
            labelPlacement="stacked"
            autocapitalize="sentences"
            [label]="textos.nota"
            [maxlength]="120"
            [value]="campos().nota"
            (ionInput)="escribir('nota', $event.detail.value)"
          />
        </ion-item>
      </ion-list>

      @if (editando()) {
        <div class="p-4">
          <ion-button expand="block" fill="outline" color="danger" (click)="confirmando.set(true)">
            {{ textos.eliminarSerie }}
          </ion-button>
        </div>
      }
      <ion-alert
        [isOpen]="confirmando()"
        [header]="textos.confirmarEliminarSerie"
        [buttons]="botonesEliminar"
        (didDismiss)="confirmando.set(false)"
      />
    </ion-content>
  `,
})
export class FormularioSerie implements OnInit {
  readonly nombre = input.required<string>();
  readonly tipoEjercicio = input.required<TipoEjercicio>();
  readonly inicial = input.required<SerieInicial>();
  /** En cardio se anotan minutos y distancia. */
  readonly cardio = input(false);
  readonly editando = input(false);
  readonly objetivo = input<string | null>(null);
  /** La serie que ocupaba este lugar la última vez. */
  readonly referencia = input<string | null>(null);
  /** En peso corporal son lastre o, en negativo, asistencia. */
  readonly kgSugeridos = input<number | null>(null);
  /** Escala de esfuerzo que pide el plan. */
  readonly escalaPrevista = input<EscalaEsfuerzo>('rir');
  readonly errorGuardar = input<string | null>(null);
  readonly aceptado = output<Serie>();
  readonly eliminar = output<void>();
  readonly cerrar = output<void>();

  protected readonly textos = TEXTOS.sesion;
  protected readonly tipos = Object.keys(TEXTOS.sesion.tiposSerie) as TipoSerie[];
  protected readonly rir = RIR;
  protected readonly rpe = RPE;

  protected readonly campos = signal<Record<Campo, string>>({
    kg: '',
    repeticiones: '',
    duracion: '',
    distancia: '',
    nota: '',
  });
  protected readonly tipo = signal<TipoSerie>('normal');
  protected readonly carga = signal<Carga>('corporal');
  protected readonly medida = signal<Medida>('repeticiones');
  protected readonly porLado = signal(false);
  protected readonly escala = signal<EscalaEsfuerzo | null>(null);
  protected readonly valor = signal<number | 'mas-de-2' | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly confirmando = signal(false);

  protected readonly botonesEliminar = [
    { text: TEXTOS.sesion.cancelar, role: 'cancel' },
    { text: TEXTOS.sesion.eliminar, role: 'destructive', handler: () => this.eliminar.emit() },
  ];

  ngOnInit(): void {
    const { medida, serie } = this.inicial();
    const { esfuerzo, duracionSeg, distanciaM } = serie;
    const corporal = this.tipoEjercicio() === 'corporal';
    const kg = serie.kg === null ? null : corporal ? Math.abs(serie.kg) : serie.kg;

    this.tipo.set(serie.tipo);
    this.medida.set(medida);
    this.porLado.set(serie.porLado);
    this.carga.set(corporal ? cargaDe(serie.kg) : 'corporal');
    this.campos.set({
      kg: kg === null || (corporal && kg === 0) ? '' : aCampoKg(kg),
      repeticiones: aCampo(serie.repeticiones ?? NaN),
      duracion: aCampo(duracionSeg === null ? NaN : duracionSeg / (this.cardio() ? 60 : 1)),
      distancia: aCampo(distanciaM ? distanciaM / 1000 : NaN),
      nota: serie.nota ?? '',
    });
    this.escala.set(esfuerzo ? ('rpe' in esfuerzo ? 'rpe' : 'rir') : this.escalaPrevista());
    this.valor.set(esfuerzo ? ('rpe' in esfuerzo ? esfuerzo.rpe : esfuerzo.rir) : null);
  }

  protected textoSugeridos(): string {
    return mostrarCarga(this.tipoEjercicio(), this.kgSugeridos());
  }

  protected usarSugeridos(): void {
    const kg = this.kgSugeridos()!;
    const corporal = this.tipoEjercicio() === 'corporal';
    if (corporal) {
      this.carga.set(cargaDe(kg));
    }
    this.escribir('kg', corporal && kg === 0 ? '' : aCampoKg(Math.abs(kg)));
  }

  protected pideKg(): boolean {
    const tipo = this.tipoEjercicio();
    return tipo === 'corporal' ? this.carga() !== 'corporal' : tipo !== 'sin-carga';
  }

  protected escribir(campo: Campo, valor: string | number | null | undefined): void {
    this.campos.update((campos) => ({ ...campos, [campo]: String(valor ?? '') }));
    this.error.set(null);
  }

  protected elegirEscala(escala: EscalaEsfuerzo | null): void {
    if (escala !== this.escala()) {
      this.escala.set(escala);
      this.valor.set(null);
    }
  }

  protected aceptar(): void {
    const c = this.campos();
    // Vacío es "sin dato"; algo que no es un número queda como `NaN` y no valida.
    const numero = (texto: string) => (texto.trim() === '' ? null : aNumero(texto));
    const porTiempo = this.medida() === 'tiempo';
    const duracion = porTiempo ? numero(c.duracion) : null;
    const distancia = this.cardio() ? numero(c.distancia) : null;
    let kg = this.pideKg() ? leerKg(c.kg) : null;
    if (this.pideKg() && this.tipoEjercicio() === 'corporal') {
      if (kg === null) {
        this.error.set(this.textos.errores.kg);
        return;
      }
      kg = this.carga() === 'asistencia' ? -kg : kg;
    }

    const serie: Serie = {
      tipo: this.tipo(),
      kg,
      pesoCorporalKg: null,
      repeticiones: porTiempo ? null : numero(c.repeticiones),
      porLado: !this.cardio() && this.porLado(),
      duracionSeg: duracion === null ? null : Math.round(duracion * (this.cardio() ? 60 : 1)),
      distanciaM: distancia === null ? null : distancia * 1000,
      esfuerzo: this.esfuerzo(),
      nota: c.nota.trim() || undefined,
    };
    const invalida: ErrorSerie | null = validarSerie(this.tipoEjercicio(), serie);
    if (invalida) {
      this.error.set(this.textos.errores[invalida]);
    } else {
      this.aceptado.emit(serie);
    }
  }

  private esfuerzo(): Esfuerzo | null {
    const [escala, valor] = [this.escala(), this.valor()];
    if (escala === null || valor === null) {
      return null;
    }
    return escala === 'rpe' ? { rpe: Number(valor) } : { rir: valor };
  }
}
