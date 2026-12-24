import { Component, computed, inject, signal } from '@angular/core';
import { IonBadge } from '@ionic/angular/ion-badge';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonFab } from '@ionic/angular/ion-fab';
import { IonFabButton } from '@ionic/angular/ion-fab-button';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonModal } from '@ionic/angular/ion-modal';
import { IonSearchbar } from '@ionic/angular/ion-searchbar';
import { IonSelect } from '@ionic/angular/ion-select';
import { IonSelectOption } from '@ionic/angular/ion-select-option';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';
import {
  Ejercicio,
  filtrarEjercicios,
  GRUPOS_MUSCULARES,
  GrupoMuscular,
} from '../../core/ejercicio';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { TEXTOS } from '../../textos';
import { FormularioEjercicio } from './formulario-ejercicio';

@Component({
  selector: 'app-ejercicios',
  imports: [
    FormularioEjercicio,
    IonBadge,
    IonButton,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToolbar,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ textos.ejercicios.titulo }}</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar
          [placeholder]="textos.ejercicios.buscar"
          [debounce]="150"
          (ionInput)="busqueda.set($event.detail.value ?? '')"
        />
        <div class="px-4">
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.ejercicios.cancelar"
            [attr.aria-label]="textos.ejercicios.grupo"
            [value]="grupo()"
            (ionChange)="grupo.set($event.detail.value)"
          >
            <ion-select-option [value]="null">{{ textos.ejercicios.todos }}</ion-select-option>
            @for (opcion of grupos; track opcion) {
              <ion-select-option [value]="opcion">{{ textos.grupos[opcion] }}</ion-select-option>
            }
          </ion-select>
        </div>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.ejercicios.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textos.ejercicios.reintentar }}</ion-button>
        </div>
      } @else if (ejercicios() !== null) {
        <ion-list class="pb-20">
          @for (ejercicio of visibles(); track ejercicio.id) {
            <ion-item
              [button]="ejercicio.propio"
              [detail]="ejercicio.propio"
              (click)="editar(ejercicio)"
            >
              <ion-label class="ion-text-wrap">
                <h2>{{ ejercicio.nombre }}</h2>
                <p>{{ textos.tipos[ejercicio.tipo] }} · {{ textos.grupos[ejercicio.grupo] }}</p>
              </ion-label>
              @if (ejercicio.propio) {
                <ion-badge slot="end">{{ textos.ejercicios.propio }}</ion-badge>
              }
            </ion-item>
          } @empty {
            <p class="p-6 text-center opacity-70">{{ textos.ejercicios.sinResultados }}</p>
          }
        </ion-list>
      }

      @if (ejercicios() !== null) {
        <ion-fab slot="fixed" vertical="bottom" horizontal="end">
          <ion-fab-button [attr.aria-label]="textos.ejercicios.nuevo" (click)="crear()">
            <ion-icon name="add" />
          </ion-fab-button>
        </ion-fab>
      }
    </ion-content>

    <ion-modal [isOpen]="formulario() !== null" (didDismiss)="formulario.set(null)">
      <ng-template>
        <app-formulario-ejercicio
          [ejercicio]="formulario()?.ejercicio ?? null"
          [existentes]="ejercicios() ?? []"
          (cambiado)="alCambiar()"
          (cerrar)="formulario.set(null)"
        />
      </ng-template>
    </ion-modal>
  `,
})
export class Ejercicios {
  private readonly repositorio = inject(EjerciciosRepository);
  protected readonly textos = TEXTOS;
  protected readonly grupos = GRUPOS_MUSCULARES;

  protected readonly ejercicios = signal<Ejercicio[] | null>(null);
  protected readonly errorCarga = signal(false);
  protected readonly busqueda = signal('');
  protected readonly grupo = signal<GrupoMuscular | null>(null);
  /** Abierto si no es `null`; sin ejercicio, es un alta. */
  protected readonly formulario = signal<{ ejercicio: Ejercicio | null } | null>(null);
  protected readonly visibles = computed(() =>
    filtrarEjercicios(this.ejercicios() ?? [], this.busqueda(), this.grupo()),
  );

  constructor() {
    addIcons({ add });
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    try {
      this.ejercicios.set(await this.repositorio.listar());
      this.errorCarga.set(false);
    } catch (error) {
      console.error('No se pudieron cargar los ejercicios', error);
      this.errorCarga.set(true);
    }
  }

  protected crear(): void {
    this.formulario.set({ ejercicio: null });
  }

  protected editar(ejercicio: Ejercicio): void {
    if (ejercicio.propio) {
      this.formulario.set({ ejercicio });
    }
  }

  protected alCambiar(): void {
    this.formulario.set(null);
    void this.cargar();
  }
}
