import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonAlert } from '@ionic/angular/ion-alert';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonBadge } from '@ionic/angular/ion-badge';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonListHeader } from '@ionic/angular/ion-list-header';
import { IonModal } from '@ionic/angular/ion-modal';
import { IonRouterLink } from '@ionic/angular/ion-router-link';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { NavController } from '@ionic/angular/nav-controller';
import { Ejercicio } from '../../core/ejercicio';
import { fechaLocal } from '../../core/fecha';
import { ContenidoPlan, validarPlan } from '../../core/plan';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { Plan, PlanesRepository, ResumenVersion } from '../../data/planes.repository';
import { TEXTOS } from '../../textos';
import { textoError } from './formato';
import { VistaPlan } from './vista-plan';

@Component({
  selector: 'app-detalle-plan',
  imports: [
    IonAlert,
    IonBackButton,
    IonBadge,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonModal,
    IonRouterLink,
    IonTitle,
    IonToolbar,
    RouterLink,
    VistaPlan,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/plan" />
        </ion-buttons>
        <ion-title>{{ plan()?.nombre }}</ion-title>
        @if (plan()) {
          <ion-buttons slot="end">
            <ion-button [routerLink]="['/plan', id, 'editar']">{{ textos.editar }}</ion-button>
          </ion-buttons>
        }
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textos.reintentar }}</ion-button>
        </div>
      } @else if (plan() === null) {
        <p class="p-6 text-center opacity-70">{{ textos.noExiste }}</p>
      } @else if (plan(); as actual) {
        @if (actual.activo) {
          <div class="px-4 pt-3">
            <ion-badge>{{ textos.activo }}</ion-badge>
          </div>
        }
        <app-vista-plan [contenido]="actual.contenido" [ejercicios]="ejercicios()" />

        @if (error(); as mensaje) {
          <p class="px-4 text-sm text-(--ion-color-danger)" role="alert">{{ mensaje }}</p>
        }
        <div class="flex flex-col gap-2 p-4">
          @if (!actual.activo) {
            <ion-button expand="block" [disabled]="ocupado()" (click)="pedirActivar()">
              {{ textos.activar }}
            </ion-button>
          }
          <ion-button
            expand="block"
            fill="outline"
            color="danger"
            [disabled]="ocupado()"
            (click)="confirmandoEliminar.set(true)"
          >
            {{ textos.eliminar }}
          </ion-button>
        </div>

        <ion-list>
          <ion-list-header>
            <ion-label>{{ textos.versiones }}</ion-label>
          </ion-list-header>
          @for (version of versiones(); track version.numero) {
            <ion-item button (click)="ver(version.numero)">
              <ion-label
                >{{ textos.version(version.numero) }} · {{ fecha(version.fecha) }}</ion-label
              >
            </ion-item>
          }
        </ion-list>
      }

      <ion-modal [isOpen]="consulta() !== null" (didDismiss)="consulta.set(null)">
        <ng-template>
          <ion-header>
            <ion-toolbar>
              <ion-title>{{ textos.version(consulta()?.numero ?? 0) }}</ion-title>
              <ion-buttons slot="end">
                <ion-button (click)="consulta.set(null)">{{ textos.cerrar }}</ion-button>
              </ion-buttons>
            </ion-toolbar>
          </ion-header>
          <ion-content>
            @if (consulta(); as version) {
              <app-vista-plan [contenido]="version.contenido" [ejercicios]="ejercicios()" />
            }
          </ion-content>
        </ng-template>
      </ion-modal>

      <ion-alert
        [isOpen]="confirmandoActivar()"
        [header]="textos.confirmarActivar"
        [message]="textos.detalleActivar"
        [buttons]="botonesActivar"
        (didDismiss)="confirmandoActivar.set(false)"
      />
      <ion-alert
        [isOpen]="confirmandoEliminar()"
        [header]="textos.confirmarEliminar"
        [message]="textos.detalleEliminar"
        [buttons]="botonesEliminar"
        (didDismiss)="confirmandoEliminar.set(false)"
      />
    </ion-content>
  `,
})
export class DetallePlan {
  private readonly planes = inject(PlanesRepository);
  private readonly ejerciciosRepository = inject(EjerciciosRepository);
  private readonly navegacion = inject(NavController);
  protected readonly textos = TEXTOS.plan;
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

  /** `undefined` mientras carga; `null` si no existe. */
  protected readonly plan = signal<Plan | null | undefined>(undefined);
  protected readonly versiones = signal<ResumenVersion[]>([]);
  protected readonly ejercicios = signal<ReadonlyMap<string, Ejercicio>>(new Map());
  protected readonly consulta = signal<{ numero: number; contenido: ContenidoPlan } | null>(null);
  protected readonly errorCarga = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly confirmandoActivar = signal(false);
  protected readonly confirmandoEliminar = signal(false);

  protected readonly botonesActivar = [
    { text: TEXTOS.plan.cancelar, role: 'cancel' },
    { text: TEXTOS.plan.activar, handler: () => void this.activar() },
  ];
  protected readonly botonesEliminar = [
    { text: TEXTOS.plan.cancelar, role: 'cancel' },
    { text: TEXTOS.plan.eliminar, role: 'destructive', handler: () => void this.eliminar() },
  ];

  constructor() {
    effect(() => {
      this.planes.cambios();
      untracked(() => void this.cargar());
    });
  }

  protected async cargar(): Promise<void> {
    try {
      const [plan, versiones, todos] = await Promise.all([
        this.planes.obtener(this.id),
        this.planes.versiones(this.id),
        this.ejerciciosRepository.listarTodos(),
      ]);
      this.ejercicios.set(new Map(todos.map((e) => [e.id, e])));
      this.versiones.set(versiones);
      this.plan.set(plan);
      this.error.set(null);
      this.errorCarga.set(false);
    } catch (error) {
      console.error('No se pudo cargar el plan', error);
      this.errorCarga.set(true);
    }
  }

  protected fecha(iso: string): string {
    return iso.split('-').reverse().join('/');
  }

  protected async ver(numero: number): Promise<void> {
    try {
      const contenido = await this.planes.obtenerVersion(this.id, numero);
      this.consulta.set(contenido && { numero, contenido });
    } catch (error) {
      console.error('No se pudo cargar la versión', error);
      this.error.set(this.textos.errorCarga);
    }
  }

  protected async pedirActivar(): Promise<void> {
    const { nombre, contenido } = this.plan()!;
    const invalido = validarPlan(nombre, contenido, true);
    if (invalido) {
      this.error.set(textoError(invalido, contenido));
      return;
    }
    const hayOtro = (await this.planes.listar()).some((p) => p.activo && p.id !== this.id);
    if (hayOtro) {
      this.confirmandoActivar.set(true);
    } else {
      await this.activar();
    }
  }

  private async activar(): Promise<void> {
    await this.escribir(() => this.planes.activar(this.id, fechaLocal()));
  }

  private async eliminar(): Promise<void> {
    if (await this.escribir(() => this.planes.archivar(this.id))) {
      await this.navegacion.navigateBack('/tabs/plan');
    }
  }

  /** Evita que un doble toque escriba dos veces. Indica si funcionó. */
  private async escribir(operacion: () => Promise<void>): Promise<boolean> {
    if (this.ocupado()) {
      return false;
    }
    this.ocupado.set(true);
    try {
      await operacion();
      return true;
    } catch (error) {
      console.error('No se pudo guardar el plan', error);
      this.error.set(this.textos.errorGuardar);
      return false;
    } finally {
      this.ocupado.set(false);
    }
  }
}
