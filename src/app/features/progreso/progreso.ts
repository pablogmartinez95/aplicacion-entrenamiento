import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { IonButton } from '@ionic/angular/ion-button';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonModal } from '@ionic/angular/ion-modal';
import { IonSegment } from '@ionic/angular/ion-segment';
import { IonSegmentButton } from '@ionic/angular/ion-segment-button';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { NavController } from '@ionic/angular/nav-controller';
import { fechaLocal } from '../../core/fecha';
import {
  inicioPeriodo,
  numeroDeDia,
  Peso,
  promediosSemanales,
  tramosSeguidos,
} from '../../core/progreso';
import { RegistrosRepository } from '../../data/registros.repository';
import { SesionesRepository, SesionTerminada } from '../../data/sesiones.repository';
import { TEXTOS } from '../../textos';
import { textoFecha, textoFechaCorta } from '../compartido/fechas';
import { GraficoLineas, PuntoGrafico } from '../compartido/grafico-lineas';
import { FormularioRegistro } from '../registro/formulario-registro';

/** Meses de cada periodo; `null` para todo. */
const PERIODOS = { trimestre: 3, anio: 12, todo: null } as const;
type Periodo = keyof typeof PERIODOS;

@Component({
  selector: 'app-progreso',
  imports: [
    FormularioRegistro,
    GraficoLineas,
    IonButton,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonSegment,
    IonSegmentButton,
    IonTitle,
    IonToolbar,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ textos.titulo }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <section class="px-4 pt-4">
        <h2 class="font-bold">{{ textos.peso }}</h2>
        @if (errorPesos()) {
          <div class="flex flex-col items-center gap-3 p-6 text-center">
            <p>{{ textos.errorPesos }}</p>
            <ion-button (click)="cargarPesos()">{{ textos.reintentar }}</ion-button>
          </div>
        } @else if (pesos(); as datos) {
          @if (ultimo(); as semana) {
            <p class="text-2xl font-bold">{{ semana.valor }}</p>
            <p class="text-sm opacity-70">{{ semana.detalle }}</p>
            @if (semana.diferencia) {
              <p class="text-sm opacity-70">{{ semana.diferencia }}</p>
            }
            <ion-segment class="mt-2" [value]="periodo()" (ionChange)="elegir($event.detail.value)">
              @for (opcion of periodos; track opcion) {
                <ion-segment-button [value]="opcion">{{
                  textos.periodos[opcion]
                }}</ion-segment-button>
              }
            </ion-segment>
            @if (grafico(); as lineas) {
              <app-grafico-lineas
                [tramos]="lineas.tramos"
                [sueltos]="lineas.sueltos"
                [descripcion]="textos.grafico"
              />
              <p class="flex justify-center gap-4 text-xs opacity-70">
                <span class="flex items-center gap-1">
                  <span class="size-2 rounded-full bg-current opacity-35"></span>
                  {{ textos.cadaDia }}
                </span>
                <span class="flex items-center gap-1">
                  <span class="h-0.5 w-4 bg-(--ion-color-primary)"></span>
                  {{ textos.promedio }}
                </span>
              </p>
            } @else {
              <p class="py-6 text-center opacity-70">{{ textos.sinPesosEnPeriodo }}</p>
            }
          } @else {
            <p class="py-2 opacity-70">{{ textos.sinPesos }}</p>
          }
        }
        <ion-button class="mt-2" expand="block" fill="outline" (click)="registrando.set(true)">
          {{ textos.anotar }}
        </ion-button>
      </section>

      <section class="pt-4">
        <h2 class="px-4 font-bold">{{ textos.sesiones }}</h2>
        @if (errorSesiones()) {
          <div class="flex flex-col items-center gap-3 p-6 text-center">
            <p>{{ textos.errorSesiones }}</p>
            <ion-button (click)="cargarSesiones()">{{ textos.reintentar }}</ion-button>
          </div>
        } @else if (historial(); as lista) {
          <ion-list>
            @for (sesion of lista; track sesion.id) {
              <ion-item button (click)="abrir(sesion.id)">
                <ion-label class="ion-text-wrap">
                  <h3 class="font-bold">{{ sesion.titulo }}</h3>
                  <p>{{ sesion.detalle }}</p>
                </ion-label>
              </ion-item>
            } @empty {
              <p class="px-4 opacity-70">{{ textos.sinSesiones }}</p>
            }
          </ion-list>
        }
      </section>

      <ion-modal [isOpen]="registrando()" (didDismiss)="registrando.set(false)">
        <ng-template>
          <app-formulario-registro
            [fechaInicial]="hoy()"
            (guardado)="registrando.set(false)"
            (cerrar)="registrando.set(false)"
          />
        </ng-template>
      </ion-modal>
    </ion-content>
  `,
})
export class Progreso {
  private readonly registros = inject(RegistrosRepository);
  private readonly sesiones = inject(SesionesRepository);
  private readonly navegacion = inject(NavController);
  protected readonly textos = TEXTOS.progreso;
  protected readonly periodos = Object.keys(PERIODOS) as Periodo[];

  /** `undefined` mientras carga. */
  protected readonly pesos = signal<Peso[] | undefined>(undefined);
  private readonly terminadas = signal<SesionTerminada[] | undefined>(undefined);
  protected readonly errorPesos = signal(false);
  protected readonly errorSesiones = signal(false);
  protected readonly periodo = signal<Periodo>('trimestre');
  protected readonly registrando = signal(false);
  protected readonly hoy = signal(fechaLocal());

  /** El último promedio semanal, sin importar el periodo elegido. */
  protected readonly ultimo = computed(() => {
    const [anterior, ultimo] = [undefined, ...promediosSemanales(this.pesos() ?? [])].slice(-2);
    if (!ultimo) {
      return null;
    }
    // Lo que no llega a verse con un decimal no es un cambio.
    const cambio = anterior ? Math.round((ultimo.kg - anterior.kg) * 10) / 10 : 0;
    return {
      valor: textoPeso(ultimo.kg),
      detalle: this.textos.semanaDel(textoFechaCorta(ultimo.lunes)),
      diferencia: !anterior
        ? null
        : cambio === 0
          ? this.textos.sinCambios(textoFechaCorta(anterior.lunes))
          : this.textos.diferencia(textoDiferencia(cambio), textoFechaCorta(anterior.lunes)),
    };
  });

  protected readonly grafico = computed(() => {
    const meses = PERIODOS[this.periodo()];
    const desde = meses === null ? '' : inicioPeriodo(this.hoy(), meses);
    const pesos = (this.pesos() ?? []).filter((p) => p.fecha >= desde);
    if (pesos.length === 0) {
      return null;
    }
    const sueltos: PuntoGrafico[] = pesos.map((p) => ({
      dia: numeroDeDia(p.fecha),
      valor: p.kg,
      fecha: textoFechaCorta(p.fecha),
      texto: textoPeso(p.kg),
    }));
    const tramos = tramosSeguidos(promediosSemanales(pesos)).map((tramo) =>
      tramo.map((p) => ({
        dia: p.dia,
        valor: p.kg,
        fecha: this.textos.semanaDel(textoFechaCorta(p.lunes)),
        texto: textoPeso(p.kg),
      })),
    );
    return { sueltos, tramos };
  });

  protected readonly historial = computed(() =>
    this.terminadas()?.map((s) => ({
      id: s.id,
      titulo: `${textoFecha(s.fecha)} · ${s.rutinaNombre}`,
      detalle: [
        this.textos.minutos(Math.round(s.duracionSeg / 60)),
        this.textos.series(s.series),
        s.rendimiento === null ? null : this.textos.rendimiento(s.rendimiento),
      ]
        .filter((parte) => parte !== null)
        .join(' · '),
    })),
  );

  constructor() {
    effect(() => {
      this.registros.cambios();
      untracked(() => void this.cargarPesos());
    });
    effect(() => {
      this.sesiones.cambios();
      untracked(() => void this.cargarSesiones());
    });
  }

  /** Al entrar a la pestaña puede haber cambiado el día. */
  ionViewWillEnter(): void {
    this.hoy.set(fechaLocal());
  }

  protected async cargarPesos(): Promise<void> {
    try {
      this.pesos.set(await this.registros.pesos());
      this.errorPesos.set(false);
    } catch (error) {
      console.error('No se pudieron cargar los pesos', error);
      this.errorPesos.set(true);
    }
  }

  protected async cargarSesiones(): Promise<void> {
    try {
      this.terminadas.set(await this.sesiones.terminadas());
      this.errorSesiones.set(false);
    } catch (error) {
      console.error('No se pudieron cargar las sesiones', error);
      this.errorSesiones.set(true);
    }
  }

  protected elegir(periodo: unknown): void {
    this.periodo.set(periodo as Periodo);
  }

  protected abrir(sesionId: string): void {
    void this.navegacion.navigateForward(['/sesion', sesionId, 'resumen'], {
      queryParams: { desde: 'progreso' },
    });
  }
}

function textoPeso(kg: number): string {
  return `${kg.toLocaleString('es', { maximumFractionDigits: 1 })} kg`;
}

/** Con signo, también al subir. */
function textoDiferencia(kg: number): string {
  return `${kg.toLocaleString('es', { maximumFractionDigits: 1, signDisplay: 'exceptZero' })} kg`;
}
