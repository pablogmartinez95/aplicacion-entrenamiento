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
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import {
  Ejercicio,
  ErrorEjercicio,
  GRUPOS_MUSCULARES,
  GrupoMuscular,
  TIPOS_EJERCICIO,
  validarEjercicio,
} from '../../core/ejercicio';
import { TipoEjercicio } from '../../core/serie';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { TEXTOS } from '../../textos';

/** Alta y edición de un ejercicio propio. */
@Component({
  selector: 'app-formulario-ejercicio',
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
    IonToolbar,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="cerrar.emit()">{{ textos.cancelar }}</ion-button>
        </ion-buttons>
        <ion-title>{{ ejercicio() ? textos.editar : textos.nuevo }}</ion-title>
        <ion-buttons slot="end">
          <ion-button [strong]="true" [disabled]="ocupado()" (click)="guardar()">
            {{ textos.guardar }}
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-list>
        <ion-item>
          <ion-input
            labelPlacement="stacked"
            autocapitalize="sentences"
            [label]="textos.nombre"
            [maxlength]="80"
            [value]="nombre()"
            (ionInput)="escribirNombre($event.detail.value ?? '')"
          />
        </ion-item>
        <ion-item>
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [label]="textos.tipo"
            [value]="tipo()"
            (ionChange)="tipo.set($event.detail.value)"
          >
            @for (opcion of tipos; track opcion) {
              <ion-select-option [value]="opcion">{{ nombresTipos[opcion] }}</ion-select-option>
            }
          </ion-select>
        </ion-item>
        <ion-item>
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [label]="textos.grupo"
            [value]="grupo()"
            (ionChange)="grupo.set($event.detail.value)"
          >
            @for (opcion of grupos; track opcion) {
              <ion-select-option [value]="opcion">{{ nombresGrupos[opcion] }}</ion-select-option>
            }
          </ion-select>
        </ion-item>
      </ion-list>

      @if (error(); as clave) {
        <p class="px-4 text-sm text-(--ion-color-danger)" role="alert">
          {{ textos.errores[clave] }}
        </p>
      }

      @if (ejercicio()) {
        <div class="p-4">
          <ion-button
            expand="block"
            fill="outline"
            color="danger"
            [disabled]="ocupado()"
            (click)="confirmando.set(true)"
          >
            {{ textos.eliminar }}
          </ion-button>
        </div>
      }

      <ion-alert
        [isOpen]="confirmando()"
        [header]="textos.confirmarEliminar"
        [buttons]="botonesEliminar"
        (didDismiss)="confirmando.set(false)"
      />
    </ion-content>
  `,
})
export class FormularioEjercicio implements OnInit {
  private readonly repositorio = inject(EjerciciosRepository);
  protected readonly textos = TEXTOS.ejercicios;
  protected readonly nombresTipos = TEXTOS.tipos;
  protected readonly nombresGrupos = TEXTOS.grupos;
  protected readonly tipos = TIPOS_EJERCICIO;
  protected readonly grupos = GRUPOS_MUSCULARES;

  /** `null` para crear uno nuevo. */
  readonly ejercicio = input.required<Ejercicio | null>();
  readonly existentes = input.required<Ejercicio[]>();
  /** Datos propuestos para un ejercicio nuevo. */
  readonly inicial = input<{ nombre: string; tipo?: TipoEjercicio; grupo?: GrupoMuscular }>();
  /** Con el id del ejercicio guardado o eliminado. */
  readonly cambiado = output<string>();
  readonly cerrar = output<void>();

  protected readonly nombre = signal('');
  protected readonly tipo = signal<TipoEjercicio>('barra');
  protected readonly grupo = signal<GrupoMuscular>('pecho');
  protected readonly error = signal<ErrorEjercicio | 'guardar' | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly confirmando = signal(false);

  protected readonly botonesEliminar = [
    { text: TEXTOS.ejercicios.cancelar, role: 'cancel' },
    { text: TEXTOS.ejercicios.eliminar, role: 'destructive', handler: () => void this.eliminar() },
  ];

  ngOnInit(): void {
    const ejercicio = this.ejercicio();
    if (ejercicio) {
      this.nombre.set(ejercicio.nombre);
      this.tipo.set(ejercicio.tipo);
      this.grupo.set(ejercicio.grupo);
    } else {
      const inicial = this.inicial();
      this.nombre.set(inicial?.nombre ?? '');
      this.tipo.set(inicial?.tipo ?? this.tipo());
      this.grupo.set(inicial?.grupo ?? this.grupo());
    }
  }

  protected escribirNombre(nombre: string): void {
    this.nombre.set(nombre);
    this.error.set(null);
  }

  protected async guardar(): Promise<void> {
    const datos = { id: this.ejercicio()?.id, nombre: this.nombre() };
    const invalido = validarEjercicio(datos, this.existentes());
    if (invalido) {
      this.error.set(invalido);
      return;
    }
    await this.escribir(() =>
      this.repositorio.guardar({ ...datos, tipo: this.tipo(), grupo: this.grupo() }),
    );
  }

  private async eliminar(): Promise<void> {
    const { id } = this.ejercicio()!;
    await this.escribir(async () => {
      await this.repositorio.archivar(id);
      return id;
    });
  }

  /** Evita que un doble toque guarde dos veces. */
  private async escribir(operacion: () => Promise<string>): Promise<void> {
    if (this.ocupado()) {
      return;
    }
    this.ocupado.set(true);
    try {
      this.cambiado.emit(await operacion());
    } catch (error) {
      console.error('No se pudo guardar el ejercicio', error);
      this.error.set('guardar');
      this.ocupado.set(false);
    }
  }
}
