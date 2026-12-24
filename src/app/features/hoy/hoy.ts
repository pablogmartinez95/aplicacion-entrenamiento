import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBadge } from '@ionic/angular/ion-badge';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonRouterLink } from '@ionic/angular/ion-router-link';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { addIcons } from 'ionicons';
import { settingsOutline } from 'ionicons/icons';
import { esDescarga, semanaDelCiclo } from '../../core/ciclo';
import { Ejercicio } from '../../core/ejercicio';
import { diaDeLaSemana, fechaLocal } from '../../core/fecha';
import { rutinaEnDescarga, rutinasDelDia } from '../../core/plan';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { Plan, PlanesRepository } from '../../data/planes.repository';
import { TEXTOS } from '../../textos';
import { VistaRutina } from '../plan/vista-rutina';

@Component({
  selector: 'app-hoy',
  imports: [
    IonBadge,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonRouterLink,
    IonTitle,
    IonToolbar,
    RouterLink,
    VistaRutina,
  ],
  host: {
    class: 'flex h-full flex-col',
    // Con la app abierta de un día para otro, al volver cambia la rutina.
    '(document:visibilitychange)': 'alVolver()',
  },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ textos.titulo }}</ion-title>
        <ion-buttons slot="end">
          <ion-button routerLink="/ajustes" [attr.aria-label]="tituloAjustes">
            <ion-icon slot="icon-only" name="settings-outline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textos.reintentar }}</ion-button>
        </div>
      } @else if (plan() === null) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p class="opacity-70">{{ textos.sinPlan }}</p>
          <ion-button routerLink="/tabs/plan">{{ textos.irAlPlan }}</ion-button>
        </div>
      } @else if (dia(); as hoy) {
        <div class="flex flex-wrap items-center gap-2 px-4 pt-3">
          <span class="font-bold">{{ plan()!.nombre }}</span>
          @if (hoy.semana !== null) {
            <span class="opacity-70">{{ textos.semana(hoy.semana, hoy.total) }}</span>
          }
          @if (hoy.descarga) {
            <ion-badge color="warning">{{ textos.descarga }}</ion-badge>
          }
        </div>
        @for (rutina of hoy.rutinas; track rutina.clave) {
          <app-vista-rutina [rutina]="rutina" [ejercicios]="ejercicios()" />
        } @empty {
          <p class="p-6 text-center opacity-70">{{ textos.sinRutina }}</p>
        }
      }
    </ion-content>
  `,
})
export class Hoy {
  private readonly planes = inject(PlanesRepository);
  private readonly ejerciciosRepository = inject(EjerciciosRepository);
  protected readonly textos = TEXTOS.hoy;
  protected readonly tituloAjustes = TEXTOS.ajustes.titulo;

  /** El plan activo: `undefined` mientras carga; `null` si no hay. */
  protected readonly plan = signal<Plan | null | undefined>(undefined);
  protected readonly ejercicios = signal<ReadonlyMap<string, Ejercicio>>(new Map());
  protected readonly errorCarga = signal(false);
  private readonly fecha = signal(fechaLocal());

  protected readonly dia = computed(() => {
    const plan = this.plan();
    if (!plan) {
      return null;
    }
    const { ciclo } = plan.contenido;
    const semana = ciclo && semanaDelCiclo(plan.fechaActivacion!, this.fecha(), ciclo.semanas);
    const descarga = ciclo && semana !== null && esDescarga(semana, ciclo) ? ciclo.descarga : null;
    const rutinas = rutinasDelDia(plan.contenido, diaDeLaSemana(this.fecha()));
    return {
      semana,
      total: ciclo?.semanas ?? 0,
      descarga: descarga !== null,
      rutinas: descarga ? rutinas.map((r) => rutinaEnDescarga(r, descarga)) : rutinas,
    };
  });

  constructor() {
    addIcons({ settingsOutline });
    effect(() => {
      this.planes.cambios();
      untracked(() => void this.cargar());
    });
  }

  /** Al entrar a la pestaña: pueden haber cambiado el día o los ejercicios. */
  ionViewWillEnter(): void {
    void this.cargar();
  }

  protected alVolver(): void {
    if (document.visibilityState === 'visible') {
      void this.cargar();
    }
  }

  protected async cargar(): Promise<void> {
    this.fecha.set(fechaLocal());
    try {
      const [plan, todos] = await Promise.all([
        this.planes.obtenerActivo(),
        this.ejerciciosRepository.listarTodos(),
      ]);
      this.ejercicios.set(new Map(todos.map((e) => [e.id, e])));
      this.plan.set(plan);
      this.errorCarga.set(false);
    } catch (error) {
      console.error('No se pudo cargar la rutina', error);
      this.errorCarga.set(true);
    }
  }
}
