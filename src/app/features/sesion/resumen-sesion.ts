import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonBackButton } from '@ionic/angular/ion-back-button';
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
import { NavController } from '@ionic/angular/nav-controller';
import { recordsDeSesion } from '../../core/historial';
import { resumirSesion, SesionGuardada } from '../../core/sesion';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { TEXTOS } from '../../textos';
import { textoMarca } from '../compartido/marcas';
import { resumenSerie } from './formato';
import { aNumero } from '../compartido/numeros';

/** Lo que quedó de una sesión terminada, con sus series y su valoración. */
@Component({
  selector: 'app-resumen-sesion',
  imports: [
    IonBackButton,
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
          <ion-back-button [defaultHref]="destino" />
        </ion-buttons>
        <ion-title>{{ textos.titulo }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textosSesion.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textosSesion.reintentar }}</ion-button>
        </div>
      } @else if (sesion() === null) {
        <p class="p-6 text-center opacity-70">{{ textosSesion.noExiste }}</p>
      } @else if (sesion(); as actual) {
        <div class="px-4 pt-4">
          <h2 class="text-lg font-bold">{{ actual.rutinaNombre }}</h2>
          @if (resumen(); as datos) {
            <p>
              {{
                datos.previstas
                  ? textos.series(datos.hechas, datos.previstas)
                  : textos.seriesSinPlan(datos.extra)
              }}
            </p>
            @if (datos.previstas && datos.extra) {
              <p class="text-sm opacity-70">{{ textos.seriesExtra(datos.extra) }}</p>
            }
          }
        </div>
        @if (records().length > 0) {
          <section class="px-4 pt-4">
            <h3 class="font-bold">{{ textos.records }}</h3>
            @for (ejercicio of records(); track $index) {
              <div class="pt-2">
                <p>{{ ejercicio.titulo }}</p>
                @for (linea of ejercicio.lineas; track linea) {
                  <p class="text-sm opacity-70">{{ linea }}</p>
                }
              </div>
            }
          </section>
        }
        @if (realizados().length > 0) {
          <section class="px-4 pt-4">
            <h3 class="font-bold">{{ textos.ejercicios }}</h3>
            @for (ejercicio of realizados(); track ejercicio.id) {
              <div class="pt-2">
                <p>{{ ejercicio.titulo }}</p>
                @for (linea of ejercicio.lineas; track $index) {
                  <p class="text-sm opacity-70">{{ linea }}</p>
                }
              </div>
            }
          </section>
        }
        <ion-list>
          <ion-item>
            <ion-input
              type="number"
              inputmode="numeric"
              labelPlacement="stacked"
              [label]="textos.duracion"
              [value]="minutos()"
              (ionInput)="minutos.set(texto($event.detail.value))"
            />
          </ion-item>
          <ion-item>
            <ion-select
              interface="action-sheet"
              [cancelText]="textosSesion.cancelar"
              [label]="textos.rendimiento"
              [value]="rendimiento()"
              (ionChange)="rendimiento.set($event.detail.value)"
            >
              <ion-select-option [value]="null">{{ textosSesion.sinIndicar }}</ion-select-option>
              @for (nivel of niveles; track nivel) {
                <ion-select-option [value]="nivel">{{ nivel }}</ion-select-option>
              }
            </ion-select>
          </ion-item>
          <ion-item>
            <ion-textarea
              labelPlacement="stacked"
              autocapitalize="sentences"
              [label]="textos.nota"
              [autoGrow]="true"
              [maxlength]="500"
              [value]="nota()"
              (ionInput)="nota.set(texto($event.detail.value))"
            />
          </ion-item>
        </ion-list>
        @if (error(); as mensaje) {
          <p class="px-4 text-sm text-(--ion-color-danger)" role="alert">{{ mensaje }}</p>
        }
        <div class="p-4">
          <ion-button expand="block" (click)="listo()">{{ textos.listo }}</ion-button>
        </div>
      }
    </ion-content>
  `,
})
export class ResumenDeSesion {
  private readonly sesiones = inject(SesionesRepository);
  private readonly ejercicios = inject(EjerciciosRepository);
  private readonly navegacion = inject(NavController);
  private readonly ruta = inject(ActivatedRoute).snapshot;
  private readonly id = this.ruta.paramMap.get('id')!;
  /** Se abre al terminar una sesión o desde el historial de Progreso. */
  protected readonly destino =
    this.ruta.queryParamMap.get('desde') === 'progreso' ? '/tabs/progreso' : '/tabs/hoy';

  protected readonly textos = TEXTOS.resumen;
  protected readonly textosSesion = TEXTOS.sesion;
  protected readonly niveles = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  /** `undefined` mientras carga; `null` si no existe. */
  protected readonly sesion = signal<SesionGuardada | null | undefined>(undefined);
  protected readonly errorCarga = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly minutos = signal('');
  protected readonly rendimiento = signal<number | null>(null);
  protected readonly nota = signal('');
  protected readonly records = signal<{ titulo: string; lineas: string[] }[]>([]);

  private readonly nombres = signal<ReadonlyMap<string, string>>(new Map());
  private readonly etiquetas = signal<ReadonlyMap<string, string>>(new Map());

  protected readonly realizados = computed(() =>
    (this.sesion()?.ejercicios ?? []).map((e) => ({
      id: e.id,
      titulo: this.titulo(e.ejercicioId, e.equipoId),
      lineas: [
        ...(e.sustituyeA
          ? [this.textosSesion.sustituyeA(this.nombres().get(e.sustituyeA) ?? e.sustituyeA)]
          : []),
        ...(e.series.length > 0
          ? e.series.map((serie) => resumenSerie(e.tipoEjercicio, serie))
          : [e.omitido ? this.textosSesion.omitido : this.textosSesion.pendiente]),
      ],
    })),
  );

  protected readonly resumen = computed(() => {
    const sesion = this.sesion();
    return sesion ? resumirSesion(sesion) : null;
  });

  constructor() {
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    try {
      const sesion = await this.sesiones.obtener(this.id);
      if (sesion?.duracionSeg === null) {
        await this.navegacion.navigateForward(['/sesion', this.id], { replaceUrl: true });
        return;
      }
      if (sesion) {
        this.minutos.set(String(Math.round(sesion.duracionSeg! / 60)));
        this.rendimiento.set(sesion.rendimiento);
        this.nota.set(sesion.nota);
      }
      this.sesion.set(sesion);
      this.errorCarga.set(false);
      if (sesion) {
        await this.cargarDetalle(sesion);
      }
    } catch (error) {
      console.error('No se pudo cargar la sesión', error);
      this.errorCarga.set(true);
    }
  }

  /** Aparte: si falla, el resumen se puede usar igual. */
  private async cargarDetalle(sesion: SesionGuardada): Promise<void> {
    try {
      const [historial, ejercicios, equipos] = await Promise.all([
        this.sesiones.anteriores([...new Set(sesion.ejercicios.map((e) => e.ejercicioId))]),
        this.ejercicios.listarTodos(),
        this.sesiones.equipos(),
      ]);
      this.nombres.set(new Map(ejercicios.map((e) => [e.id, e.nombre])));
      this.etiquetas.set(new Map(equipos.map((e) => [e.id, e.nombre])));
      this.records.set(
        recordsDeSesion(sesion, historial).map(({ contexto, records }) => ({
          titulo: this.titulo(contexto.ejercicioId, contexto.equipoId),
          lineas: records.map((r) =>
            this.textos.record(
              TEXTOS.marcas[r.tipo],
              textoMarca(r.tipo, r.valor),
              textoMarca(r.tipo, r.anterior),
            ),
          ),
        })),
      );
    } catch (error) {
      console.error('No se pudo cargar el detalle de la sesión', error);
    }
  }

  private titulo(ejercicioId: string, equipoId: string | null): string {
    return [
      this.nombres().get(ejercicioId) ?? ejercicioId,
      equipoId && this.etiquetas().get(equipoId),
    ]
      .filter(Boolean)
      .join(' · ');
  }

  protected texto(valor: string | number | null | undefined): string {
    return String(valor ?? '');
  }

  protected async listo(): Promise<void> {
    if (await this.guardar()) {
      await this.navegacion.navigateBack(this.destino);
    }
  }

  /** También al salir con "atrás", para no perder lo escrito. */
  ionViewWillLeave(): void {
    void this.guardar();
  }

  private async guardar(): Promise<boolean> {
    const sesion = this.sesion();
    if (!sesion) {
      return true;
    }
    const minutos = aNumero(this.minutos());
    // Sin un cambio válido se conservan los segundos exactos.
    const duracionSeg =
      minutos >= 0 && minutos !== Math.round(sesion.duracionSeg! / 60)
        ? Math.round(minutos * 60)
        : sesion.duracionSeg!;
    try {
      await this.sesiones.guardarCierre(this.id, {
        duracionSeg,
        rendimiento: this.rendimiento(),
        nota: this.nota(),
      });
      return true;
    } catch (error) {
      console.error('No se pudo guardar el resumen', error);
      this.error.set(this.textosSesion.errorGuardar);
      return false;
    }
  }
}
