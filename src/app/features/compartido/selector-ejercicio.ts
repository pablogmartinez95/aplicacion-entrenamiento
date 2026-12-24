import { Component, computed, inject, output, signal } from '@angular/core';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonSearchbar } from '@ionic/angular/ion-searchbar';
import { IonSelect } from '@ionic/angular/ion-select';
import { IonSelectOption } from '@ionic/angular/ion-select-option';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import {
  Ejercicio,
  filtrarEjercicios,
  GRUPOS_MUSCULARES,
  GrupoMuscular,
} from '../../core/ejercicio';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { TEXTOS } from '../../textos';

/** Contenido de un modal para elegir un ejercicio. */
@Component({
  selector: 'app-selector-ejercicio',
  imports: [
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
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
        <ion-buttons slot="start">
          <ion-button (click)="cerrar.emit()">{{ textos.cancelar }}</ion-button>
        </ion-buttons>
        <ion-title>{{ titulo }}</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar
          [placeholder]="textos.buscar"
          [debounce]="150"
          (ionInput)="busqueda.set($event.detail.value ?? '')"
        />
        <div class="px-4">
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [attr.aria-label]="textos.grupo"
            [value]="grupo()"
            (ionChange)="grupo.set($event.detail.value)"
          >
            <ion-select-option [value]="null">{{ textos.todos }}</ion-select-option>
            @for (opcion of grupos; track opcion) {
              <ion-select-option [value]="opcion">{{ nombresGrupos[opcion] }}</ion-select-option>
            }
          </ion-select>
        </div>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textos.reintentar }}</ion-button>
        </div>
      } @else if (ejercicios() !== null) {
        <ion-list>
          @for (ejercicio of visibles(); track ejercicio.id) {
            <ion-item button (click)="elegido.emit(ejercicio)">
              <ion-label class="ion-text-wrap">
                <h2>{{ ejercicio.nombre }}</h2>
                <p>{{ nombresTipos[ejercicio.tipo] }} · {{ nombresGrupos[ejercicio.grupo] }}</p>
              </ion-label>
            </ion-item>
          } @empty {
            <p class="p-6 text-center opacity-70">{{ textos.sinResultados }}</p>
          }
        </ion-list>
      }
    </ion-content>
  `,
})
export class SelectorEjercicio {
  private readonly repositorio = inject(EjerciciosRepository);
  protected readonly textos = TEXTOS.ejercicios;
  protected readonly titulo = TEXTOS.planificado.elegir;
  protected readonly nombresTipos = TEXTOS.tipos;
  protected readonly nombresGrupos = TEXTOS.grupos;
  protected readonly grupos = GRUPOS_MUSCULARES;

  readonly elegido = output<Ejercicio>();
  readonly cerrar = output<void>();

  protected readonly ejercicios = signal<Ejercicio[] | null>(null);
  protected readonly errorCarga = signal(false);
  protected readonly busqueda = signal('');
  protected readonly grupo = signal<GrupoMuscular | null>(null);
  protected readonly visibles = computed(() =>
    filtrarEjercicios(this.ejercicios() ?? [], this.busqueda(), this.grupo()),
  );

  constructor() {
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
}
