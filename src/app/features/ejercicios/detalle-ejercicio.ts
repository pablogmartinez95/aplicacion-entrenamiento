import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonModal } from '@ionic/angular/ion-modal';
import { IonSegment } from '@ionic/angular/ion-segment';
import { IonSegmentButton } from '@ionic/angular/ion-segment-button';
import { IonSelect } from '@ionic/angular/ion-select';
import { IonSelectOption } from '@ionic/angular/ion-select-option';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { NavController } from '@ionic/angular/nav-controller';
import { Contexto } from '../../core/comparacion';
import { Ejercicio } from '../../core/ejercicio';
import { contextosUsados, rutinasUsadas, SesionAnterior, seriesDe } from '../../core/historial';
import { marcasPorSesion, numeroDeDia } from '../../core/progreso';
import { mejoresMarcas, TipoRecord } from '../../core/records';
import { Serie } from '../../core/serie';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { TEXTOS } from '../../textos';
import { textoFecha, textoFechaCorta } from '../compartido/fechas';
import { GraficoLineas } from '../compartido/grafico-lineas';
import { textoMarca } from '../compartido/marcas';
import { resumenSerie } from '../sesion/formato';
import { FormularioEjercicio } from './formulario-ejercicio';

/** Las marcas y el historial de un ejercicio. */
@Component({
  selector: 'app-detalle-ejercicio',
  imports: [
    FormularioEjercicio,
    GraficoLineas,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonSegment,
    IonSegmentButton,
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
          <ion-back-button defaultHref="/tabs/ejercicios" />
        </ion-buttons>
        <ion-title>{{ textos.titulo }}</ion-title>
        @if (editable()) {
          <ion-buttons slot="end">
            <ion-button (click)="editando.set(true)">{{ textosPlan.editar }}</ion-button>
          </ion-buttons>
        }
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textosEjercicios.reintentar }}</ion-button>
        </div>
      } @else if (ejercicio() === null) {
        <p class="p-6 text-center opacity-70">{{ textos.noExiste }}</p>
      } @else if (ejercicio(); as actual) {
        <div class="px-4 pt-4">
          <h2 class="text-lg font-bold">{{ actual.nombre }}</h2>
          <p class="text-sm opacity-70">
            {{ nombresTipos[actual.tipo] }} · {{ nombresGrupos[actual.grupo] }}
          </p>
        </div>

        @if (contextos().length === 0) {
          <p class="p-6 text-center opacity-70">{{ textos.vacio }}</p>
        } @else {
          @if (marcas().length > 0) {
            <dl class="grid grid-cols-3 gap-2 px-4 pt-4 text-center">
              @for (marca of marcas(); track marca.tipo) {
                <div class="flex flex-col-reverse justify-end">
                  <dt class="text-sm opacity-70">{{ nombresMarcas[marca.tipo] }}</dt>
                  <dd class="text-lg font-bold">{{ marca.valor }}</dd>
                </div>
              }
            </dl>
          }

          <ion-list>
            @if (contextos().length > 1) {
              <ion-item>
                <ion-select
                  interface="action-sheet"
                  [cancelText]="textosEjercicios.cancelar"
                  [label]="textosSesion.equipo"
                  [value]="elegido()"
                  (ionChange)="elegirContexto($event.detail.value)"
                >
                  @for (contexto of contextos(); track $index; let i = $index) {
                    <ion-select-option [value]="i">{{
                      nombreContexto(contexto)
                    }}</ion-select-option>
                  }
                </ion-select>
              </ion-item>
            }
            @if (rutinas().length > 1) {
              <ion-item>
                <ion-select
                  interface="action-sheet"
                  [cancelText]="textosEjercicios.cancelar"
                  [label]="textos.rutina"
                  [value]="rutina()"
                  (ionChange)="rutina.set($event.detail.value)"
                >
                  <ion-select-option [value]="null">{{ textos.todasLasRutinas }}</ion-select-option>
                  @for (opcion of rutinas(); track opcion.clave) {
                    <ion-select-option [value]="opcion.clave">{{
                      opcion.nombre
                    }}</ion-select-option>
                  }
                </ion-select>
              </ion-item>
            }
          </ion-list>

          @if (grafico(); as actual) {
            <section class="px-4 pt-2">
              @if (actual.opciones.length > 1) {
                <ion-segment [value]="actual.marca" (ionChange)="elegirMarca($event.detail.value)">
                  @for (opcion of actual.opciones; track opcion) {
                    <ion-segment-button [value]="opcion">{{
                      textos.selector[opcion]
                    }}</ion-segment-button>
                  }
                </ion-segment>
              }
              <app-grafico-lineas
                [tramos]="[actual.puntos]"
                [descripcion]="textos.evolucion(nombresMarcas[actual.marca])"
              />
            </section>
          }

          <ion-list>
            @for (sesion of lista(); track sesion.id) {
              <ion-item>
                <ion-label class="ion-text-wrap">
                  <h3 class="font-bold">{{ sesion.fecha }} · {{ sesion.rutina }}</h3>
                  @for (serie of sesion.series; track $index) {
                    <p>{{ serie }}</p>
                  }
                </ion-label>
              </ion-item>
            }
          </ion-list>
        }
      }

      <ion-modal [isOpen]="editando()" (didDismiss)="editando.set(false)">
        <ng-template>
          <app-formulario-ejercicio
            [ejercicio]="ejercicio() ?? null"
            [existentes]="existentes()"
            (cambiado)="alCambiar()"
            (cerrar)="editando.set(false)"
          />
        </ng-template>
      </ion-modal>
    </ion-content>
  `,
})
export class DetalleEjercicio {
  private readonly repositorio = inject(EjerciciosRepository);
  private readonly sesiones = inject(SesionesRepository);
  private readonly navegacion = inject(NavController);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

  protected readonly textos = TEXTOS.historial;
  protected readonly textosEjercicios = TEXTOS.ejercicios;
  protected readonly textosSesion = TEXTOS.sesion;
  protected readonly textosPlan = TEXTOS.plan;
  protected readonly nombresTipos = TEXTOS.tipos;
  protected readonly nombresGrupos = TEXTOS.grupos;
  protected readonly nombresMarcas = TEXTOS.marcas;

  /** `undefined` mientras carga; `null` si no existe. */
  protected readonly ejercicio = signal<Ejercicio | null | undefined>(undefined);
  /** Los que no se eliminaron, para no repetir nombres al editar. */
  protected readonly existentes = signal<Ejercicio[]>([]);
  private readonly historial = signal<SesionAnterior[]>([]);
  private readonly equipos = signal<ReadonlyMap<string, string>>(new Map());
  protected readonly errorCarga = signal(false);
  protected readonly editando = signal(false);
  /** Posición en `contextos`. */
  protected readonly elegido = signal(0);
  /** `null` para todas. */
  protected readonly rutina = signal<string | null>(null);

  protected readonly editable = computed(() => {
    const ejercicio = this.ejercicio();
    return !!ejercicio?.propio && this.existentes().some((e) => e.id === ejercicio.id);
  });
  protected readonly contextos = computed(() => contextosUsados(this.historial(), this.id));
  private readonly contexto = computed(() => this.contextos()[this.elegido()]);
  private readonly conSeries = computed(() => {
    const contexto = this.contexto();
    return contexto
      ? this.historial().filter((sesion) => seriesDe(sesion, contexto).length > 0)
      : [];
  });
  /** De todas las rutinas, como los récords. */
  protected readonly marcas = computed(() => {
    const contexto = this.contexto();
    if (!contexto) {
      return [];
    }
    const marcas = mejoresMarcas(this.historial(), contexto);
    return (['peso', '1rm', 'volumen'] satisfies TipoRecord[]).flatMap((tipo) => {
      const valor = marcas[tipo];
      return valor === null ? [] : [{ tipo, valor: textoMarca(tipo, valor) }];
    });
  });
  protected readonly rutinas = computed(() => rutinasUsadas(this.conSeries()));
  private readonly filtradas = computed(() => {
    const rutina = this.rutina();
    return this.conSeries().filter((sesion) => rutina === null || sesion.rutinaId === rutina);
  });
  private readonly marcaElegida = signal<TipoRecord>('peso');
  /** `null` si ninguna marca tiene al menos dos sesiones. */
  protected readonly grafico = computed(() => {
    const contexto = this.contexto();
    if (!contexto) {
      return null;
    }
    const series = (['peso', '1rm', 'volumen'] satisfies TipoRecord[])
      .map((marca) => ({ marca, datos: marcasPorSesion(this.filtradas(), contexto, marca) }))
      .filter(({ datos }) => datos.length > 1);
    const actual = series.find((s) => s.marca === this.marcaElegida()) ?? series[0];
    return actual
      ? {
          marca: actual.marca,
          opciones: series.map((s) => s.marca),
          puntos: actual.datos.map(({ fecha, kg }) => ({
            dia: numeroDeDia(fecha),
            valor: kg,
            fecha: textoFechaCorta(fecha),
            texto: textoMarca(actual.marca, kg),
          })),
        }
      : null;
  });
  protected readonly lista = computed(() => {
    const contexto = this.contexto();
    return this.filtradas().map((sesion) => ({
      id: sesion.id,
      fecha: textoFecha(sesion.fecha),
      rutina: sesion.rutinaNombre,
      series: seriesDe(sesion, contexto).map((serie: Serie) =>
        resumenSerie(contexto.tipoEjercicio, serie),
      ),
    }));
  });

  constructor() {
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    try {
      const [todos, existentes, historial, equipos] = await Promise.all([
        this.repositorio.listarTodos(),
        this.repositorio.listar(),
        this.sesiones.anteriores([this.id]),
        this.sesiones.equipos(),
      ]);
      this.existentes.set(existentes);
      this.historial.set(historial);
      this.equipos.set(new Map(equipos.map((e) => [e.id, e.nombre])));
      this.ejercicio.set(todos.find((e) => e.id === this.id) ?? null);
      this.errorCarga.set(false);
    } catch (error) {
      console.error('No se pudo cargar el historial', error);
      this.errorCarga.set(true);
    }
  }

  /** Con el tipo solo si el mismo equipo se usó con más de uno. */
  protected nombreContexto({ equipoId, tipoEjercicio }: Contexto): string {
    const equipo = (equipoId && this.equipos().get(equipoId)) || this.textosSesion.sinEquipo;
    const repetido = this.contextos().filter((c) => c.equipoId === equipoId).length > 1;
    return repetido ? `${equipo} · ${this.nombresTipos[tipoEjercicio]}` : equipo;
  }

  protected elegirContexto(posicion: number): void {
    this.elegido.set(posicion);
    this.rutina.set(null);
  }

  protected elegirMarca(marca: unknown): void {
    this.marcaElegida.set(marca as TipoRecord);
  }

  protected async alCambiar(): Promise<void> {
    this.editando.set(false);
    await this.cargar();
    // Si se eliminó, ya no hay nada que editar aquí.
    if (!this.existentes().some((e) => e.id === this.id)) {
      await this.navegacion.pop();
    }
  }
}
