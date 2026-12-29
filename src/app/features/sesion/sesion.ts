import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonActionSheet } from '@ionic/angular/ion-action-sheet';
import { IonAlert } from '@ionic/angular/ion-alert';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonBadge } from '@ionic/angular/ion-badge';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonModal } from '@ionic/angular/ion-modal';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { NavController } from '@ionic/angular/nav-controller';
import { addIcons } from 'ionicons';
import { ellipsisVertical } from 'ionicons/icons';
import { Ejercicio } from '../../core/ejercicio';
import { Serie } from '../../core/serie';
import {
  duracionHasta,
  EjercicioSesion,
  ejercicioNuevo,
  resumirSesion,
  SerieGuardada,
  serieInicial,
  SerieInicial,
  SesionGuardada,
  sustituir,
} from '../../core/sesion';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { TEXTOS } from '../../textos';
import { PedirPeso } from '../compartido/pedir-peso';
import { SelectorEjercicio } from '../compartido/selector-ejercicio';
import { resumenPlanificado } from '../plan/formato';
import { resumenSerie } from './formato';
import { FormularioSerie } from './formulario-serie';
import { SelectorEquipo } from './selector-equipo';

/** Lo que muestra el modal. */
type Ventana =
  | {
      tipo: 'serie';
      ejercicio: EjercicioSesion;
      serieId: string;
      inicial: SerieInicial;
      /** `null` si es una serie nueva. */
      anterior: SerieGuardada | null;
    }
  /** Sin ejercicio, se agrega uno; con él, se sustituye. */
  | { tipo: 'selector'; reemplaza: EjercicioSesion | null }
  | { tipo: 'equipo'; ejercicio: EjercicioSesion };

/** La sesión en curso. Cada acción se guarda en el momento. */
@Component({
  selector: 'app-sesion',
  imports: [
    FormularioSerie,
    IonActionSheet,
    IonAlert,
    IonBackButton,
    IonBadge,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonTitle,
    IonToolbar,
    PedirPeso,
    SelectorEjercicio,
    SelectorEquipo,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/hoy" />
        </ion-buttons>
        <ion-title>{{ sesion()?.rutinaNombre }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textos.reintentar }}</ion-button>
        </div>
      } @else if (sesion() === null) {
        <p class="p-6 text-center opacity-70">{{ textos.noExiste }}</p>
      } @else if (sesion(); as actual) {
        @if (actual.descarga) {
          <div class="px-4 pt-3">
            <ion-badge color="warning">{{ textosHoy.descarga }}</ion-badge>
          </div>
        }
        @for (e of actual.ejercicios; track e.id) {
          <section class="mt-3">
            <div class="flex items-start justify-between gap-2 pl-4">
              <div class="pt-2">
                <h2 class="text-lg font-bold" [class.opacity-50]="e.omitido">
                  {{ nombreDe(e.ejercicioId) }}
                </h2>
                <p class="text-sm opacity-70">
                  @if (e.sustituyeA) {
                    {{ textos.sustituyeA(nombreDe(e.sustituyeA)) }} ·
                  }
                  @if (e.previsto) {
                    {{ prevision(e) }}
                  } @else {
                    {{ textos.agregado }}
                  }
                </p>
              </div>
              @if (e.series.length === 0) {
                <ion-button
                  fill="clear"
                  [attr.aria-label]="textos.opciones + ': ' + nombreDe(e.ejercicioId)"
                  (click)="opciones.set(e)"
                >
                  <ion-icon slot="icon-only" name="ellipsis-vertical" />
                </ion-button>
              }
            </div>

            @if (e.omitido) {
              <p class="px-4 text-sm font-bold opacity-70">{{ textos.omitido }}</p>
            } @else {
              <ion-list>
                @for (serie of e.series; track serie.id; let i = $index) {
                  <ion-item button [detail]="false" (click)="editarSerie(e, serie)">
                    <span slot="start" class="w-5 opacity-60">{{ i + 1 }}</span>
                    <ion-label class="ion-text-wrap">{{ texto(e, serie) }}</ion-label>
                  </ion-item>
                }
              </ion-list>
              <div class="flex flex-wrap items-center gap-1 px-2">
                <ion-button (click)="anotar(e)">{{ textos.anotar }}</ion-button>
                <ion-button fill="clear" (click)="ventana.set({ tipo: 'equipo', ejercicio: e })">
                  {{ textos.equipo }}: {{ equipoDe(e) }}
                </ion-button>
              </div>
            }
          </section>
        }

        @if (error(); as mensaje) {
          <p class="px-4 pt-3 text-sm text-(--ion-color-danger)" role="alert">{{ mensaje }}</p>
        }
        <div class="mt-6 flex flex-col gap-2 p-4">
          <ion-button
            expand="block"
            fill="outline"
            (click)="ventana.set({ tipo: 'selector', reemplaza: null })"
          >
            {{ textos.agregarEjercicio }}
          </ion-button>
          <ion-button expand="block" [disabled]="ocupado()" (click)="pedirTerminar()">
            {{ textos.terminar }}
          </ion-button>
          <ion-button
            expand="block"
            fill="clear"
            color="danger"
            [disabled]="ocupado()"
            (click)="confirmandoDescartar.set(true)"
          >
            {{ textos.descartar }}
          </ion-button>
        </div>
      }

      <ion-modal [isOpen]="ventana() !== null" (didDismiss)="ventana.set(null)">
        <ng-template>
          @if (ventana(); as abierta) {
            @switch (abierta.tipo) {
              @case ('serie') {
                <app-formulario-serie
                  [nombre]="nombreDe(abierta.ejercicio.ejercicioId)"
                  [tipoEjercicio]="abierta.ejercicio.tipoEjercicio"
                  [inicial]="abierta.inicial"
                  [cardio]="esCardio(abierta.ejercicio.ejercicioId)"
                  [editando]="abierta.anterior !== null"
                  [objetivo]="abierta.ejercicio.previsto ? prevision(abierta.ejercicio) : null"
                  [escalaPrevista]="abierta.ejercicio.previsto?.esfuerzo?.escala ?? 'rir'"
                  [errorGuardar]="error()"
                  (aceptado)="guardarSerie($event)"
                  (eliminar)="eliminarSerie()"
                  (cerrar)="ventana.set(null)"
                />
              }
              @case ('selector') {
                <app-selector-ejercicio
                  (elegido)="elegirEjercicio($event)"
                  (cerrar)="ventana.set(null)"
                />
              }
              @case ('equipo') {
                <app-selector-equipo
                  (elegido)="elegirEquipo($event)"
                  (cerrar)="ventana.set(null)"
                />
              }
            }
          }
        </ng-template>
      </ion-modal>

      <ion-action-sheet
        [isOpen]="opciones() !== null"
        [header]="opciones() ? nombreDe(opciones()!.ejercicioId) : ''"
        [buttons]="botonesOpciones()"
        (didDismiss)="opciones.set(null)"
      />
      <ion-alert
        [isOpen]="confirmandoTerminar()"
        [header]="resumen()?.anotadas ? textos.confirmarTerminar : textos.sinSeries"
        [message]="mensajeTerminar()"
        [buttons]="botonesTerminar()"
        (didDismiss)="confirmandoTerminar.set(false)"
      />
      <ion-alert
        [isOpen]="confirmandoDescartar()"
        [header]="textos.confirmarDescartar"
        [message]="textos.detalleDescartar"
        [buttons]="botonesDescartar"
        (didDismiss)="confirmandoDescartar.set(false)"
      />
      <app-pedir-peso
        [abierto]="pidiendoPeso()"
        [sugerido]="pesoSugerido()"
        [textoAceptar]="textoGuardarPeso"
        (respondido)="anotarPeso($event)"
        (cancelado)="pidiendoPeso.set(false)"
      />
    </ion-content>
  `,
})
export class PantallaSesion {
  private readonly sesiones = inject(SesionesRepository);
  private readonly ejerciciosRepository = inject(EjerciciosRepository);
  private readonly navegacion = inject(NavController);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

  protected readonly textos = TEXTOS.sesion;
  protected readonly textosHoy = TEXTOS.hoy;
  protected readonly textoGuardarPeso = TEXTOS.pesoCorporal.guardar;

  /** `undefined` mientras carga; `null` si no existe. */
  protected readonly sesion = signal<SesionGuardada | null | undefined>(undefined);
  private readonly ejercicios = signal<ReadonlyMap<string, Ejercicio>>(new Map());
  private readonly equipos = signal<ReadonlyMap<string, string>>(new Map());
  protected readonly errorCarga = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly ventana = signal<Ventana | null>(null);
  protected readonly opciones = signal<EjercicioSesion | null>(null);
  protected readonly confirmandoTerminar = signal(false);
  protected readonly confirmandoDescartar = signal(false);
  protected readonly pidiendoPeso = signal(false);
  protected readonly pesoSugerido = signal<number | null>(null);

  protected readonly resumen = computed(() => {
    const sesion = this.sesion();
    return sesion ? resumirSesion(sesion) : null;
  });
  protected readonly mensajeTerminar = computed(() => {
    const resumen = this.resumen();
    if (!resumen?.anotadas) {
      return this.textos.sinSeriesDetalle;
    }
    return resumen.faltantes ? this.textos.faltan(resumen.faltantes) : '';
  });
  protected readonly botonesTerminar = computed(() =>
    this.resumen()?.anotadas
      ? [
          { text: TEXTOS.sesion.seguir, role: 'cancel' },
          { text: TEXTOS.sesion.aceptarTerminar, handler: () => void this.terminar() },
        ]
      : [{ text: TEXTOS.sesion.entendido, role: 'cancel' }],
  );
  protected readonly botonesDescartar = [
    { text: TEXTOS.sesion.cancelar, role: 'cancel' },
    {
      text: TEXTOS.sesion.aceptarDescartar,
      role: 'destructive',
      handler: () => void this.descartar(),
    },
  ];
  /** Solo para ejercicios sin series. */
  protected readonly botonesOpciones = computed(() => {
    const e = this.opciones();
    if (!e) {
      return [];
    }
    return [
      {
        text: this.textos.sustituir,
        handler: (): void => this.ventana.set({ tipo: 'selector', reemplaza: e }),
      },
      {
        text: e.omitido ? this.textos.deshacerOmision : this.textos.omitir,
        handler: (): void =>
          void this.escribir(() =>
            this.sesiones.actualizarEjercicio({ ...e, omitido: !e.omitido }),
          ),
      },
      ...(e.previsto
        ? []
        : [
            {
              text: this.textos.quitar,
              role: 'destructive',
              handler: (): void => void this.escribir(() => this.sesiones.quitarEjercicio(e.id)),
            },
          ]),
      { text: this.textos.cancelar, role: 'cancel' },
    ];
  });

  constructor() {
    addIcons({ ellipsisVertical });
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    try {
      const [sesion, todos, equipos] = await Promise.all([
        this.sesiones.obtener(this.id),
        this.ejerciciosRepository.listarTodos(),
        this.sesiones.equipos(),
      ]);
      // Una sesión terminada ya no se edita.
      if (sesion && sesion.duracionSeg !== null) {
        await this.navegacion.navigateForward(['/sesion', this.id, 'resumen'], {
          replaceUrl: true,
        });
        return;
      }
      this.ejercicios.set(new Map(todos.map((e) => [e.id, e])));
      this.equipos.set(new Map(equipos.map((e) => [e.id, e.nombre])));
      this.sesion.set(sesion);
      this.errorCarga.set(false);
    } catch (error) {
      console.error('No se pudo cargar la sesión', error);
      this.errorCarga.set(true);
    }
  }

  protected nombreDe(ejercicioId: string): string {
    return this.ejercicios().get(ejercicioId)?.nombre ?? ejercicioId;
  }

  protected esCardio(ejercicioId: string): boolean {
    return this.ejercicios().get(ejercicioId)?.grupo === 'cardio';
  }

  protected equipoDe({ equipoId }: EjercicioSesion): string {
    return (equipoId && this.equipos().get(equipoId)) || this.textos.sinEquipo;
  }

  protected prevision({ previsto }: EjercicioSesion): string {
    // La progresión se usará para sugerir cargas; aquí sería ruido.
    return resumenPlanificado({ ...previsto!, progresion: null });
  }

  protected texto(ejercicio: EjercicioSesion, serie: Serie): string {
    return resumenSerie(ejercicio.tipoEjercicio, serie);
  }

  protected anotar(ejercicio: EjercicioSesion): void {
    const inicial = serieInicial(ejercicio);
    const sinDatos = ejercicio.series.length === 0 && !ejercicio.previsto;
    if (sinDatos && this.esCardio(ejercicio.ejercicioId)) {
      inicial.medida = 'tiempo';
    }
    this.error.set(null);
    this.ventana.set({
      tipo: 'serie',
      ejercicio,
      // El id se fija al abrir: un doble toque en "Guardar" no anota dos series.
      serieId: crypto.randomUUID(),
      inicial,
      anterior: null,
    });
  }

  protected editarSerie(ejercicio: EjercicioSesion, serie: SerieGuardada): void {
    this.error.set(null);
    this.ventana.set({
      tipo: 'serie',
      ejercicio,
      serieId: serie.id,
      inicial: { medida: serie.duracionSeg === null ? 'repeticiones' : 'tiempo', serie },
      anterior: serie,
    });
  }

  protected async guardarSerie(serie: Serie): Promise<void> {
    const abierta = this.ventana();
    if (abierta?.tipo !== 'serie') {
      return;
    }
    const { ejercicio, serieId, anterior } = abierta;
    const pesoCorporalKg =
      ejercicio.tipoEjercicio === 'corporal'
        ? (anterior?.pesoCorporalKg ?? this.sesion()!.pesoCorporalKg)
        : null;
    const guardada = await this.escribir(() =>
      this.sesiones.guardarSerie(ejercicio.id, { ...serie, id: serieId, pesoCorporalKg }),
    );
    if (guardada) {
      this.ventana.set(null);
    }
  }

  protected async eliminarSerie(): Promise<void> {
    const abierta = this.ventana();
    if (
      abierta?.tipo === 'serie' &&
      (await this.escribir(() => this.sesiones.eliminarSerie(abierta.serieId)))
    ) {
      this.ventana.set(null);
    }
  }

  protected async elegirEjercicio({ id, tipo }: Ejercicio): Promise<void> {
    const abierta = this.ventana();
    if (abierta?.tipo !== 'selector') {
      return;
    }
    const { reemplaza } = abierta;
    this.ventana.set(null);
    const guardado = await this.escribir(() =>
      reemplaza
        ? this.sesiones.actualizarEjercicio(sustituir(reemplaza, id, tipo))
        : this.sesiones.agregarEjercicio(this.id, ejercicioNuevo(id, tipo)),
    );
    if (guardado && tipo === 'corporal' && this.sesion()!.pesoCorporalKg === null) {
      this.pesoSugerido.set(await this.sesiones.ultimoPesoCorporal().catch(() => null));
      this.pidiendoPeso.set(true);
    }
  }

  protected async elegirEquipo(equipoId: string | null): Promise<void> {
    const abierta = this.ventana();
    if (abierta?.tipo !== 'equipo') {
      return;
    }
    this.ventana.set(null);
    await this.escribir(() => this.sesiones.elegirEquipo(abierta.ejercicio.id, equipoId));
  }

  protected async anotarPeso(kg: number | null): Promise<void> {
    this.pidiendoPeso.set(false);
    if (kg !== null) {
      await this.escribir(() =>
        this.sesiones.anotarPesoCorporal(this.id, this.sesion()!.fecha, kg),
      );
    }
  }

  protected pedirTerminar(): void {
    this.confirmandoTerminar.set(true);
  }

  private async terminar(): Promise<void> {
    const { inicio } = this.sesion()!;
    // Al recargar, una sesión terminada lleva al resumen.
    await this.escribir(() => this.sesiones.terminar(this.id, duracionHasta(inicio, new Date())));
  }

  private async descartar(): Promise<void> {
    if (this.ocupado()) {
      return;
    }
    this.ocupado.set(true);
    try {
      await this.sesiones.descartar(this.id);
      await this.navegacion.navigateBack('/tabs/hoy');
    } catch (error) {
      console.error('No se pudo descartar la sesión', error);
      this.error.set(this.textos.errorGuardar);
    } finally {
      this.ocupado.set(false);
    }
  }

  /** Escribe y vuelve a leer; la pantalla solo cambia si se guardó. Indica si funcionó. */
  private async escribir(operacion: () => Promise<void>): Promise<boolean> {
    if (this.ocupado()) {
      return false;
    }
    this.ocupado.set(true);
    try {
      await operacion();
      this.error.set(null);
      await this.cargar();
      return true;
    } catch (error) {
      console.error('No se pudo guardar la sesión', error);
      this.error.set(this.textos.errorGuardar);
      return false;
    } finally {
      this.ocupado.set(false);
    }
  }
}
