import { Component, inject, input, OnInit, output, signal } from '@angular/core';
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
import { IonTextarea } from '@ionic/angular/ion-textarea';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { fechaLocal } from '../../core/fecha';
import {
  ErrorRegistro,
  NIVELES,
  RegistroDiario,
  registroVacio,
  validarRegistro,
} from '../../core/registro';
import { RegistrosRepository } from '../../data/registros.repository';
import { TEXTOS } from '../../textos';
import { aNumero } from '../compartido/numeros';

type Escala = 'suenoCalidad' | 'energia' | 'hambre' | 'estres';

/** Lo que hay en los campos, con los números como se escribieron. */
interface Campos extends Record<Escala, number | null> {
  peso: string;
  sueno: string;
  molestias: string;
}

/** Anotar o corregir el registro de un día. */
@Component({
  selector: 'app-formulario-registro',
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
    IonTextarea,
    IonTitle,
    IonToolbar,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar.emit()">{{ textos.cancelar }}</ion-button>
        </ion-buttons>
        <ion-title>{{ textos.titulo }}</ion-title>
        <ion-buttons slot="end">
          <ion-button [strong]="true" [disabled]="ocupado() || !campos()" (click)="guardar()">
            {{ textos.guardar }}
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-list>
        <ion-item>
          <ion-input
            type="date"
            labelPlacement="stacked"
            [label]="textos.fecha"
            [max]="hoy"
            [value]="fecha()"
            (ionChange)="cambiarFecha($event)"
          />
        </ion-item>
      </ion-list>

      @if (error(); as clave) {
        <p class="px-4 text-sm text-(--ion-color-danger)" role="alert">
          {{ textos.errores[clave] }}
        </p>
      }

      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar(fecha())">{{ textos.reintentar }}</ion-button>
        </div>
      } @else if (campos(); as actual) {
        <ion-list>
          <ion-item>
            <ion-input
              inputmode="decimal"
              labelPlacement="stacked"
              [label]="textos.peso"
              [value]="actual.peso"
              (ionInput)="escribir('peso', $event.detail.value)"
            />
          </ion-item>
          <ion-item>
            <ion-input
              inputmode="decimal"
              labelPlacement="stacked"
              [label]="textos.suenoHoras"
              [value]="actual.sueno"
              (ionInput)="escribir('sueno', $event.detail.value)"
            />
          </ion-item>
          @for (escala of escalas; track escala) {
            <ion-item>
              <ion-select
                interface="action-sheet"
                [cancelText]="textos.cancelar"
                [label]="textos[escala]"
                [value]="actual[escala]"
                (ionChange)="elegir(escala, $event.detail.value)"
              >
                <ion-select-option [value]="null">{{ textos.sinIndicar }}</ion-select-option>
                @for (nivel of niveles; track nivel) {
                  <ion-select-option [value]="nivel">{{ nivel }}</ion-select-option>
                }
              </ion-select>
            </ion-item>
          }
          <ion-item>
            <ion-textarea
              labelPlacement="stacked"
              autocapitalize="sentences"
              [label]="textos.molestias"
              [autoGrow]="true"
              [maxlength]="500"
              [value]="actual.molestias"
              (ionInput)="escribir('molestias', $event.detail.value)"
            />
          </ion-item>
        </ion-list>
      }

      <ion-alert
        [isOpen]="porCambiar() !== null"
        [header]="textos.descartarTitulo"
        [message]="textos.descartarDetalle"
        [buttons]="botonesDescartar"
        (didDismiss)="porCambiar.set(null)"
      />
    </ion-content>
  `,
})
export class FormularioRegistro implements OnInit {
  private readonly repositorio = inject(RegistrosRepository);
  protected readonly textos = TEXTOS.registro;
  protected readonly niveles = NIVELES;
  protected readonly escalas: Escala[] = ['suenoCalidad', 'energia', 'hambre', 'estres'];
  protected readonly hoy = fechaLocal();

  readonly fechaInicial = input.required<string>();
  readonly guardado = output<void>();
  readonly cerrar = output<void>();

  protected readonly fecha = signal('');
  /** `null` mientras carga o si no se pudo: así no se pisa lo guardado. */
  protected readonly campos = signal<Campos | null>(null);
  private original = '';
  protected readonly errorCarga = signal(false);
  protected readonly error = signal<ErrorRegistro | 'guardar' | null>(null);
  protected readonly ocupado = signal(false);
  /** La fecha elegida mientras hay cambios sin guardar. */
  protected readonly porCambiar = signal<string | null>(null);

  protected readonly botonesDescartar = [
    { text: TEXTOS.registro.seguir, role: 'cancel' },
    {
      text: TEXTOS.registro.descartar,
      role: 'destructive',
      handler: () => void this.cargar(this.porCambiar()!),
    },
  ];

  ngOnInit(): void {
    void this.cargar(this.fechaInicial());
  }

  protected async cargar(fecha: string): Promise<void> {
    this.fecha.set(fecha);
    this.campos.set(null);
    this.error.set(null);
    this.errorCarga.set(false);
    try {
      const registro = await this.repositorio.obtener(fecha);
      // Mientras tanto se pudo elegir otra fecha.
      if (fecha !== this.fecha()) {
        return;
      }
      const campos = aCampos(registro ?? registroVacio(fecha));
      this.original = JSON.stringify(campos);
      this.campos.set(campos);
    } catch (error) {
      console.error('No se pudo cargar el registro diario', error);
      this.errorCarga.set(true);
    }
  }

  protected cambiarFecha(evento: Event): void {
    const campo = evento.target as HTMLIonInputElement;
    const fecha = String(campo.value ?? '');
    if (fecha === this.fecha()) {
      return;
    }
    const valida = fecha !== '' && fecha <= this.hoy;
    const campos = this.campos();
    const conCambios = campos !== null && JSON.stringify(campos) !== this.original;
    if (valida && !conCambios) {
      void this.cargar(fecha);
      return;
    }
    // El campo vuelve a mostrar el día que se está editando.
    campo.value = this.fecha();
    if (valida) {
      this.porCambiar.set(fecha);
    } else {
      this.error.set('fecha');
    }
  }

  protected escribir(
    campo: 'peso' | 'sueno' | 'molestias',
    valor: string | number | null | undefined,
  ): void {
    this.campos.update((c) => c && { ...c, [campo]: String(valor ?? '') });
    this.error.set(null);
  }

  protected elegir(escala: Escala, nivel: number | null): void {
    this.campos.update((c) => c && { ...c, [escala]: nivel });
    this.error.set(null);
  }

  protected async guardar(): Promise<void> {
    const campos = this.campos();
    if (!campos || this.ocupado()) {
      return;
    }
    const registro = aRegistro(this.fecha(), campos);
    const invalido = validarRegistro(registro, fechaLocal());
    if (invalido) {
      this.error.set(invalido);
      return;
    }
    this.ocupado.set(true);
    try {
      await this.repositorio.guardar(registro);
      this.guardado.emit();
    } catch (error) {
      console.error('No se pudo guardar el registro diario', error);
      this.error.set('guardar');
      this.ocupado.set(false);
    }
  }
}

/** Con coma decimal, como se muestra en el resto de la pantalla. */
function aTexto(numero: number | null): string {
  return numero?.toLocaleString('es', { useGrouping: false }) ?? '';
}

function aCampos(r: RegistroDiario): Campos {
  return {
    peso: aTexto(r.pesoKg),
    sueno: aTexto(r.suenoHoras),
    suenoCalidad: r.suenoCalidad,
    energia: r.energia,
    hambre: r.hambre,
    estres: r.estres,
    molestias: r.molestias,
  };
}

function aRegistro(fecha: string, { peso, sueno, ...resto }: Campos): RegistroDiario {
  const numero = (texto: string) => (texto.trim() === '' ? null : aNumero(texto));
  return { fecha, pesoKg: numero(peso), suenoHoras: numero(sueno), ...resto };
}
