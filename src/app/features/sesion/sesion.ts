import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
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
import { buscarReferencia, emparejarReferencia, ultimoEquipo } from '../../core/comparacion';
import { Ejercicio } from '../../core/ejercicio';
import { Serie, Sesion } from '../../core/serie';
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
import { kgSugeridos, objetivoDe, Sugerencia, sugerirCarga } from '../../core/sugerencia';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { TEXTOS } from '../../textos';
import { PedirPeso } from '../compartido/pedir-peso';
import { SelectorEjercicio } from '../compartido/selector-ejercicio';
import { resumenPlanificado } from '../plan/formato';
import { BarraDescanso } from './barra-descanso';
import { TemporizadorDescanso } from './descanso';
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
      referencia: Serie | null;
      /** Los kg que se proponen para una serie nueva. */
      kgSugeridos: number | null;
    }
  /** Sin ejercicio, se agrega uno; con él, se sustituye. */
  | { tipo: 'selector'; reemplaza: EjercicioSesion | null }
  | { tipo: 'equipo'; ejercicio: EjercicioSesion };

/** La sesión en curso. Cada acción se guarda en el momento. */
@Component({
  selector: 'app-sesion',
  imports: [
    BarraDescanso,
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
                  <button
                    type="button"
                    class="cursor-pointer text-left underline decoration-dotted underline-offset-4"
                    [attr.aria-label]="textos.verHistorial(nombreDe(e.ejercicioId))"
                    (click)="verHistorial(e.ejercicioId)"
                  >
                    {{ nombreDe(e.ejercicioId) }}
                  </button>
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
                @if (sugerencias().get(e.id); as sugerencia) {
                  @if (!e.omitido) {
                    <p class="text-sm font-bold text-(--ion-color-primary)">
                      {{ textoSugerencia(sugerencia) }}
                    </p>
                  }
                }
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
                @for (fila of filas().get(e.id); track $index; let i = $index) {
                  <ion-item
                    button
                    [detail]="false"
                    (click)="fila.serie ? editarSerie(e, fila.serie) : anotar(e)"
                  >
                    <span slot="start" class="w-5 opacity-60">{{ i + 1 }}</span>
                    <ion-label class="ion-text-wrap">
                      @if (fila.serie) {
                        {{ texto(e, fila.serie) }}
                      } @else {
                        <span class="opacity-50">{{ textos.pendiente }}</span>
                      }
                      @if (fila.anterior) {
                        <p>{{ textos.anterior(texto(e, fila.anterior)) }}</p>
                      }
                    </ion-label>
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
                  [referencia]="abierta.referencia && texto(abierta.ejercicio, abierta.referencia)"
                  [kgSugeridos]="abierta.kgSugeridos"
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

    @if (sesion()) {
      <app-barra-descanso [sesionId]="sesion()!.id" [inicio]="sesion()!.inicio" />
    }
  `,
})
export class PantallaSesion {
  private readonly sesiones = inject(SesionesRepository);
  private readonly ejerciciosRepository = inject(EjerciciosRepository);
  private readonly navegacion = inject(NavController);
  private readonly temporizador = inject(TemporizadorDescanso);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

  protected readonly textos = TEXTOS.sesion;
  protected readonly textosHoy = TEXTOS.hoy;
  protected readonly textoGuardarPeso = TEXTOS.pesoCorporal.guardar;

  /** `undefined` mientras carga; `null` si no existe. */
  protected readonly sesion = signal<SesionGuardada | null | undefined>(undefined);
  private readonly ejercicios = signal<ReadonlyMap<string, Ejercicio>>(new Map());
  private readonly equipos = signal<ReadonlyMap<string, string>>(new Map());
  private readonly anteriores = signal<Sesion[]>([]);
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
  /** La última vez de cada ejercicio de la sesión. */
  private readonly referencias = computed(() => {
    const sesion = this.sesion();
    return new Map(
      (sesion?.ejercicios ?? []).map((e) => [
        e.id,
        buscarReferencia(this.anteriores(), e, {
          rutinaId: sesion!.rutinaId,
          esSustituto: e.sustituyeA !== null,
        }),
      ]),
    );
  });
  /** Por ejercicio de la sesión, sus series junto a las de la última vez. */
  protected readonly filas = computed(() => {
    const referencias = this.referencias();
    return new Map(
      (this.sesion()?.ejercicios ?? []).map((e) => [
        e.id,
        emparejarReferencia(e.series, referencias.get(e.id)?.series ?? []),
      ]),
    );
  });
  /** Solo los ejercicios previstos en los que se puede subir la carga. */
  protected readonly sugerencias = computed(() => {
    const sesion = this.sesion();
    const sugerencias = new Map<string, Sugerencia>();
    for (const e of sesion?.ejercicios ?? []) {
      const { previsto } = e;
      const sugerencia =
        previsto &&
        sugerirCarga({
          tipoEjercicio: e.tipoEjercicio,
          progresion: previsto.progresion ?? { tipo: 'ninguna' },
          objetivo: objetivoDe(previsto),
          referencia: this.referencias().get(e.id) ?? null,
          fecha: sesion!.fecha,
          enDescarga: sesion!.descarga,
        });
      if (sugerencia) {
        sugerencias.set(e.id, sugerencia);
      }
    }
    return sugerencias;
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
    // Carga al entrar, al guardar un descanso y al editar un ejercicio desde su historial.
    effect(() => {
      this.temporizador.guardados();
      this.ejerciciosRepository.cambios();
      untracked(() => void this.cargar());
    });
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
        this.temporizador.detener();
        await this.navegacion.navigateForward(['/sesion', this.id, 'resumen'], {
          replaceUrl: true,
        });
        return;
      }
      this.anteriores.set(
        await this.sesiones.anteriores([...new Set(sesion?.ejercicios.map((e) => e.ejercicioId))]),
      );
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

  protected textoSugerencia({ incrementoKg }: Sugerencia): string {
    return incrementoKg === null
      ? this.textos.puedesSubir
      : this.textos.sube(incrementoKg.toLocaleString('es'));
  }

  protected verHistorial(ejercicioId: string): void {
    void this.navegacion.navigateForward(['/ejercicio', ejercicioId]);
  }

  protected anotar(ejercicio: EjercicioSesion): void {
    const inicial = serieInicial(ejercicio);
    const sinDatos = ejercicio.series.length === 0 && !ejercicio.previsto;
    if (sinDatos && this.esCardio(ejercicio.ejercicioId)) {
      inicial.medida = 'tiempo';
    }
    this.error.set(null);
    // La primera fila sin anotar, si queda alguna, es la que toca.
    const referencia =
      this.filas()
        .get(ejercicio.id)
        ?.find((f) => !f.serie)?.anterior ?? null;
    this.ventana.set({
      tipo: 'serie',
      ejercicio,
      // El id se fija al abrir: un doble toque en "Guardar" no anota dos series.
      serieId: crypto.randomUUID(),
      inicial,
      anterior: null,
      referencia,
      kgSugeridos: kgSugeridos(
        ejercicio.tipoEjercicio,
        this.sugerencias().get(ejercicio.id) ?? null,
        referencia,
      ),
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
      referencia:
        this.filas()
          .get(ejercicio.id)
          ?.find((f) => f.serie?.id === serie.id)?.anterior ?? null,
      kgSugeridos: null,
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
      // Corregir una serie no reinicia el descanso.
      if (!anterior) {
        const previsto = ejercicio.previsto?.descansoSeg ?? null;
        this.temporizador.iniciar(this.id, serieId, previsto);
      }
    }
  }

  protected async eliminarSerie(): Promise<void> {
    const abierta = this.ventana();
    if (
      abierta?.tipo === 'serie' &&
      (await this.escribir(() => this.sesiones.eliminarSerie(abierta.serieId)))
    ) {
      this.ventana.set(null);
      if (this.temporizador.actual()?.serieId === abierta.serieId) {
        this.temporizador.detener();
      }
    }
  }

  protected async elegirEjercicio({ id, tipo }: Ejercicio): Promise<void> {
    const abierta = this.ventana();
    if (abierta?.tipo !== 'selector') {
      return;
    }
    const { reemplaza } = abierta;
    this.ventana.set(null);
    const guardado = await this.escribir(async () => {
      const nuevo = reemplaza ? sustituir(reemplaza, id, tipo) : ejercicioNuevo(id, tipo);
      nuevo.equipoId = ultimoEquipo(await this.sesiones.anteriores([id]), nuevo, {
        rutinaId: this.sesion()!.rutinaId,
        esSustituto: nuevo.sustituyeA !== null,
      });
      await (reemplaza
        ? this.sesiones.actualizarEjercicio(nuevo)
        : this.sesiones.agregarEjercicio(this.id, nuevo));
    });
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
      this.temporizador.detener();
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
