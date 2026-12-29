import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonAlert } from '@ionic/angular/ion-alert';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonInput } from '@ionic/angular/ion-input';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonModal } from '@ionic/angular/ion-modal';
import { IonReorder } from '@ionic/angular/ion-reorder';
import { IonReorderGroup } from '@ionic/angular/ion-reorder-group';
import { IonSelect } from '@ionic/angular/ion-select';
import { IonSelectOption } from '@ionic/angular/ion-select-option';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToggle } from '@ionic/angular/ion-toggle';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { NavController } from '@ionic/angular/nav-controller';
import { addIcons } from 'ionicons';
import { arrowDown, arrowUp, trashOutline } from 'ionicons/icons';
import { Ejercicio } from '../../core/ejercicio';
import { DIAS } from '../../core/fecha';
import {
  ContenidoPlan,
  contenidoIgual,
  contenidoVacio,
  EjercicioPlanificado,
  Rutina,
  validarPlan,
} from '../../core/plan';
import { Progresion } from '../../core/sugerencia';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { PlanesRepository } from '../../data/planes.repository';
import { TEXTOS } from '../../textos';
import { SelectorEjercicio } from '../compartido/selector-ejercicio';
import { resumenPlanificado, textoError } from './formato';
import { FormularioPlanificado } from './formulario-planificado';
import { aCampo, aNumero } from '../compartido/numeros';

type Valor = string | number | null | undefined;
type Descarga = NonNullable<NonNullable<ContenidoPlan['ciclo']>['descarga']>;

/** Qué ejercicio se está agregando o editando; sin `ejercicio`, todavía hay que elegirlo. */
interface Edicion {
  rutina: number;
  posicion: number | null;
  ejercicio: EjercicioPlanificado | null;
}

function nuevoPlanificado(ejercicioId: string): EjercicioPlanificado {
  return {
    ejercicioId,
    series: 3,
    repeticiones: [8, 12],
    duracionSeg: null,
    porLado: false,
    esfuerzo: null,
    descansoSeg: null,
    progresion: null,
  };
}

/** Alta y edición de un plan. Nada se guarda hasta tocar "Guardar". */
@Component({
  selector: 'app-editor-plan',
  imports: [
    FormularioPlanificado,
    IonAlert,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonReorder,
    IonReorderGroup,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToggle,
    IonToolbar,
    SelectorEjercicio,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/plan" />
        </ion-buttons>
        <ion-title>{{ id ? textos.editarPlan : textos.nuevo }}</ion-title>
        <ion-buttons slot="end">
          <ion-button
            [strong]="true"
            [disabled]="estado() !== 'listo' || ocupado()"
            (click)="guardar()"
          >
            {{ textos.guardar }}
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (estado() === 'error') {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textos.reintentar }}</ion-button>
        </div>
      } @else if (estado() === 'inexistente') {
        <p class="p-6 text-center opacity-70">{{ textos.noExiste }}</p>
      } @else if (estado() === 'listo') {
        <ion-list>
          <ion-item>
            <ion-input
              labelPlacement="stacked"
              autocapitalize="sentences"
              [label]="textos.nombre"
              [maxlength]="80"
              [value]="nombre()"
              (ionInput)="escribirNombre($event.detail.value)"
            />
          </ion-item>
          <ion-item>
            <ion-select
              interface="action-sheet"
              [cancelText]="textos.cancelar"
              [label]="textos.progresion"
              [value]="contenido().progresion.tipo"
              (ionChange)="elegirProgresion($event.detail.value)"
            >
              @for (tipo of tiposProgresion; track tipo) {
                <ion-select-option [value]="tipo">{{ progresiones[tipo] }}</ion-select-option>
              }
            </ion-select>
          </ion-item>
          @if (incremento() !== null) {
            <ion-item>
              <ion-input
                type="number"
                inputmode="decimal"
                labelPlacement="stacked"
                [label]="textos.incremento"
                [value]="campo(incremento()!)"
                (ionInput)="escribirIncremento($event.detail.value)"
              />
            </ion-item>
          }
          <ion-item>
            <ion-toggle
              [checked]="contenido().ciclo !== null"
              (ionChange)="usarCiclo($event.detail.checked)"
            >
              {{ textos.usarCiclo }}
            </ion-toggle>
          </ion-item>
          @if (contenido().ciclo; as ciclo) {
            <ion-item>
              <ion-input
                type="number"
                inputmode="numeric"
                labelPlacement="stacked"
                [label]="textos.semanas"
                [value]="campo(ciclo.semanas)"
                (ionInput)="escribirSemanas($event.detail.value)"
              />
            </ion-item>
            <ion-item>
              <ion-toggle
                [checked]="ciclo.descarga !== null"
                (ionChange)="usarDescarga($event.detail.checked)"
              >
                {{ textos.usarDescarga }}
              </ion-toggle>
            </ion-item>
            @if (ciclo.descarga; as descarga) {
              <ion-item>
                <ion-input
                  type="number"
                  inputmode="numeric"
                  labelPlacement="stacked"
                  [label]="textos.semanaDescarga"
                  [value]="campo(descarga.semana)"
                  (ionInput)="cambiarDescarga({ semana: numero($event.detail.value) })"
                />
              </ion-item>
              <ion-item>
                <ion-input
                  type="number"
                  inputmode="numeric"
                  labelPlacement="stacked"
                  [label]="textos.reduccion"
                  [value]="campo(porcentaje(descarga.reduccionSeries))"
                  (ionInput)="
                    cambiarDescarga({ reduccionSeries: numero($event.detail.value) / 100 })
                  "
                />
              </ion-item>
              <ion-item>
                <ion-input
                  type="number"
                  inputmode="numeric"
                  labelPlacement="stacked"
                  [label]="textos.rirMinimo"
                  [value]="campo(descarga.rir[0])"
                  (ionInput)="
                    cambiarDescarga({ rir: [numero($event.detail.value), descarga.rir[1]] })
                  "
                />
              </ion-item>
              <ion-item>
                <ion-input
                  type="number"
                  inputmode="numeric"
                  labelPlacement="stacked"
                  [label]="textos.rirMaximo"
                  [value]="campo(descarga.rir[1])"
                  (ionInput)="
                    cambiarDescarga({ rir: [descarga.rir[0], numero($event.detail.value)] })
                  "
                />
              </ion-item>
            }
          }
        </ion-list>

        @for (rutina of contenido().rutinas; track rutina.clave; let i = $index) {
          <section class="mt-4">
            <div class="flex items-center justify-between pl-4">
              <h2 class="text-lg font-bold">{{ textos.rutina }} {{ i + 1 }}</h2>
              <div class="flex">
                <ion-button
                  fill="clear"
                  [attr.aria-label]="textos.subirRutina"
                  [disabled]="i === 0"
                  (click)="moverRutina(i, -1)"
                >
                  <ion-icon slot="icon-only" name="arrow-up" />
                </ion-button>
                <ion-button
                  fill="clear"
                  [attr.aria-label]="textos.bajarRutina"
                  [disabled]="i === contenido().rutinas.length - 1"
                  (click)="moverRutina(i, 1)"
                >
                  <ion-icon slot="icon-only" name="arrow-down" />
                </ion-button>
                <ion-button
                  fill="clear"
                  color="danger"
                  [attr.aria-label]="textos.quitarRutina"
                  (click)="quitarRutina(i)"
                >
                  <ion-icon slot="icon-only" name="trash-outline" />
                </ion-button>
              </div>
            </div>
            <ion-list>
              <ion-item>
                <ion-input
                  labelPlacement="stacked"
                  autocapitalize="sentences"
                  [label]="textos.nombreRutina"
                  [maxlength]="60"
                  [value]="rutina.nombre"
                  (ionInput)="cambiarRutina(i, { nombre: texto($event.detail.value) })"
                />
              </ion-item>
              <ion-item>
                <ion-select
                  interface="action-sheet"
                  [cancelText]="textos.cancelar"
                  [label]="textos.dia"
                  [value]="rutina.dia"
                  (ionChange)="cambiarRutina(i, { dia: $event.detail.value })"
                >
                  @for (dia of dias; track dia) {
                    <ion-select-option [value]="dia">{{ nombresDias[dia] }}</ion-select-option>
                  }
                </ion-select>
              </ion-item>
              <ion-reorder-group [disabled]="false" (ionReorderEnd)="reordenar(i, $event)">
                @for (e of rutina.ejercicios; track $index; let j = $index) {
                  <ion-item>
                    <ion-label class="ion-text-wrap cursor-pointer" (click)="editar(i, j)">
                      <h2>{{ nombreDe(e.ejercicioId) }}</h2>
                      <p>{{ resumen(e) }}</p>
                    </ion-label>
                    <ion-button
                      slot="end"
                      fill="clear"
                      color="danger"
                      [attr.aria-label]="textos.quitarEjercicio"
                      (click)="quitarEjercicio(i, j)"
                    >
                      <ion-icon slot="icon-only" name="trash-outline" />
                    </ion-button>
                    <ion-reorder slot="end" />
                  </ion-item>
                }
              </ion-reorder-group>
            </ion-list>
            <div class="px-4">
              <ion-button expand="block" fill="clear" (click)="agregarEjercicio(i)">
                {{ textos.agregarEjercicio }}
              </ion-button>
            </div>
          </section>
        }

        <div class="p-4">
          <ion-button expand="block" fill="outline" (click)="agregarRutina()">
            {{ textos.agregarRutina }}
          </ion-button>
        </div>
      }

      <ion-modal [isOpen]="edicion() !== null" (didDismiss)="edicion.set(null)">
        <ng-template>
          @if (edicion()?.ejercicio; as ejercicio) {
            <app-formulario-planificado
              [inicial]="ejercicio"
              [nombre]="nombreDe(ejercicio.ejercicioId)"
              (aceptado)="aplicar($event)"
              (cerrar)="edicion.set(null)"
            />
          } @else {
            <app-selector-ejercicio (elegido)="elegir($event)" (cerrar)="edicion.set(null)" />
          }
        </ng-template>
      </ion-modal>

      <ion-alert
        [isOpen]="preguntando()"
        [header]="textos.descartarTitulo"
        [message]="textos.descartarDetalle"
        [buttons]="botonesSalida"
        (didDismiss)="responder($event.detail.role === 'destructive')"
      />
    </ion-content>

    @if (error(); as mensaje) {
      <p class="p-3 text-center text-sm text-(--ion-color-danger)" role="alert">{{ mensaje }}</p>
    }
  `,
})
export class EditorPlan {
  private readonly planes = inject(PlanesRepository);
  private readonly ejerciciosRepository = inject(EjerciciosRepository);
  private readonly navegacion = inject(NavController);

  protected readonly textos = TEXTOS.plan;
  protected readonly progresiones = TEXTOS.progresiones;
  protected readonly tiposProgresion = Object.keys(TEXTOS.progresiones) as Progresion['tipo'][];
  protected readonly nombresDias = TEXTOS.dias;
  protected readonly dias = DIAS;
  protected readonly resumen = resumenPlanificado;
  protected readonly campo = aCampo;
  protected readonly numero = aNumero;

  /** `null` para un plan nuevo. */
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  protected readonly estado = signal<'cargando' | 'listo' | 'error' | 'inexistente'>('cargando');
  protected readonly nombre = signal('');
  protected readonly contenido = signal<ContenidoPlan>(contenidoVacio());
  protected readonly edicion = signal<Edicion | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly preguntando = signal(false);
  protected readonly incremento = computed(() => {
    const progresion = this.contenido().progresion;
    return progresion.tipo === 'semanal' ? progresion.incrementoKg : null;
  });

  private readonly ejercicios = signal<ReadonlyMap<string, Ejercicio>>(new Map());
  private original = { nombre: '', contenido: contenidoVacio() };
  /** Un plan ya activado no puede quedar incompleto. */
  private activado = false;
  private respuesta?: (salir: boolean) => void;

  protected readonly botonesSalida = [
    { text: TEXTOS.plan.seguir, role: 'cancel' },
    { text: TEXTOS.plan.descartar, role: 'destructive' },
  ];

  constructor() {
    addIcons({ arrowDown, arrowUp, trashOutline });
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    this.estado.set('cargando');
    try {
      await this.cargarEjercicios();
      if (this.id !== null) {
        const plan = await this.planes.obtener(this.id);
        if (!plan) {
          this.estado.set('inexistente');
          return;
        }
        this.activado = plan.fechaActivacion !== null;
        this.original = { nombre: plan.nombre, contenido: plan.contenido };
        this.nombre.set(plan.nombre);
        this.contenido.set(plan.contenido);
      }
      this.estado.set('listo');
    } catch (error) {
      console.error('No se pudo cargar el plan', error);
      this.estado.set('error');
    }
  }

  /** Lo usa la ruta: con cambios sin guardar, pregunta antes de salir. */
  puedeSalir(): boolean | Promise<boolean> {
    const borrador = { nombre: this.nombre(), contenido: this.contenido() };
    if (contenidoIgual(borrador, this.original)) {
      return true;
    }
    this.respuesta?.(false);
    this.preguntando.set(true);
    return new Promise((resolver) => (this.respuesta = resolver));
  }

  protected responder(salir: boolean): void {
    this.preguntando.set(false);
    this.respuesta?.(salir);
    this.respuesta = undefined;
  }

  protected async guardar(): Promise<void> {
    const invalido = validarPlan(this.nombre(), this.contenido(), this.activado);
    if (invalido) {
      this.error.set(textoError(invalido, this.contenido()));
      return;
    }
    if (this.ocupado()) {
      return;
    }
    this.ocupado.set(true);
    try {
      const datos = { nombre: this.nombre(), contenido: this.contenido() };
      const id = await this.planes.guardar({ id: this.id ?? undefined, ...datos });
      this.original = datos;
      if (this.id === null) {
        await this.navegacion.navigateForward(['/plan', id], { replaceUrl: true });
      } else {
        await this.navegacion.navigateBack(['/plan', id]);
      }
    } catch (error) {
      console.error('No se pudo guardar el plan', error);
      this.error.set(this.textos.errorGuardar);
    } finally {
      this.ocupado.set(false);
    }
  }

  protected texto(valor: Valor): string {
    return String(valor ?? '');
  }

  protected escribirNombre(valor: Valor): void {
    this.nombre.set(this.texto(valor));
    this.error.set(null);
  }

  protected porcentaje(fraccion: number): number {
    return Math.round(fraccion * 100);
  }

  protected nombreDe(ejercicioId: string): string {
    return this.ejercicios().get(ejercicioId)?.nombre ?? ejercicioId;
  }

  protected elegirProgresion(tipo: Progresion['tipo']): void {
    this.cambiar({
      progresion: tipo === 'semanal' ? { tipo, incrementoKg: 2.5 } : { tipo },
    });
  }

  protected escribirIncremento(valor: Valor): void {
    this.cambiar({ progresion: { tipo: 'semanal', incrementoKg: aNumero(valor) } });
  }

  protected usarCiclo(usar: boolean): void {
    if (usar !== (this.contenido().ciclo !== null)) {
      this.cambiar({ ciclo: usar ? { semanas: 4, descarga: null } : null });
    }
  }

  protected escribirSemanas(valor: Valor): void {
    this.cambiar({ ciclo: { ...this.contenido().ciclo!, semanas: aNumero(valor) } });
  }

  protected usarDescarga(usar: boolean): void {
    const ciclo = this.contenido().ciclo;
    if (ciclo && usar !== (ciclo.descarga !== null)) {
      const descarga: Descarga | null = usar
        ? { semana: ciclo.semanas, reduccionSeries: 0.5, rir: [3, 4] }
        : null;
      this.cambiar({ ciclo: { ...ciclo, descarga } });
    }
  }

  protected cambiarDescarga(cambio: Partial<Descarga>): void {
    const ciclo = this.contenido().ciclo!;
    this.cambiar({ ciclo: { ...ciclo, descarga: { ...ciclo.descarga!, ...cambio } } });
  }

  protected agregarRutina(): void {
    const rutinas = this.contenido().rutinas;
    const dia = DIAS.find((d) => rutinas.every((r) => r.dia !== d)) ?? DIAS[0];
    this.cambiar({
      rutinas: [...rutinas, { clave: crypto.randomUUID(), nombre: '', dia, ejercicios: [] }],
    });
  }

  protected cambiarRutina(indice: number, cambio: Partial<Rutina>): void {
    this.cambiar({
      rutinas: this.contenido().rutinas.map((r, i) => (i === indice ? { ...r, ...cambio } : r)),
    });
  }

  protected moverRutina(indice: number, paso: -1 | 1): void {
    const rutinas = [...this.contenido().rutinas];
    [rutinas[indice], rutinas[indice + paso]] = [rutinas[indice + paso], rutinas[indice]];
    this.cambiar({ rutinas });
  }

  protected quitarRutina(indice: number): void {
    this.cambiar({ rutinas: this.contenido().rutinas.filter((_, i) => i !== indice) });
  }

  protected agregarEjercicio(rutina: number): void {
    this.edicion.set({ rutina, posicion: null, ejercicio: null });
  }

  protected editar(rutina: number, posicion: number): void {
    const ejercicio = this.contenido().rutinas[rutina].ejercicios[posicion];
    this.edicion.set({ rutina, posicion, ejercicio });
  }

  protected async elegir({ id }: Ejercicio): Promise<void> {
    this.edicion.update((e) => e && { ...e, ejercicio: nuevoPlanificado(id) });
    // Puede haber ejercicios creados después de abrir el editor.
    if (!this.ejercicios().has(id)) {
      await this.cargarEjercicios();
    }
  }

  protected aplicar(planificado: EjercicioPlanificado): void {
    const { rutina, posicion } = this.edicion()!;
    const ejercicios = [...this.contenido().rutinas[rutina].ejercicios];
    ejercicios.splice(posicion ?? ejercicios.length, posicion === null ? 0 : 1, planificado);
    this.cambiarRutina(rutina, { ejercicios });
    this.edicion.set(null);
  }

  protected quitarEjercicio(rutina: number, posicion: number): void {
    const ejercicios = this.contenido().rutinas[rutina].ejercicios;
    this.cambiarRutina(rutina, { ejercicios: ejercicios.filter((_, i) => i !== posicion) });
  }

  protected reordenar(rutina: number, evento: CustomEvent): void {
    const { from, to, complete } = evento.detail;
    // La lista la mueve Angular al cambiar los datos, no Ionic.
    complete(false);
    const ejercicios = [...this.contenido().rutinas[rutina].ejercicios];
    ejercicios.splice(to, 0, ...ejercicios.splice(from, 1));
    this.cambiarRutina(rutina, { ejercicios });
  }

  private cambiar(cambio: Partial<ContenidoPlan>): void {
    this.contenido.update((contenido) => ({ ...contenido, ...cambio }));
    this.error.set(null);
  }

  private async cargarEjercicios(): Promise<void> {
    const todos = await this.ejerciciosRepository.listarTodos();
    this.ejercicios.set(new Map(todos.map((e) => [e.id, e])));
  }
}
