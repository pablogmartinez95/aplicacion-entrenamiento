import { Component, computed, inject, signal } from '@angular/core';
import { IonAlert } from '@ionic/angular/ion-alert';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonInput } from '@ionic/angular/ion-input';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonListHeader } from '@ionic/angular/ion-list-header';
import { IonModal } from '@ionic/angular/ion-modal';
import { IonSegment } from '@ionic/angular/ion-segment';
import { IonSegmentButton } from '@ionic/angular/ion-segment-button';
import { IonSelect } from '@ionic/angular/ion-select';
import { IonSelectOption } from '@ionic/angular/ion-select-option';
import { IonTextarea } from '@ionic/angular/ion-textarea';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { NavController } from '@ionic/angular/nav-controller';
import {
  ErrorImportacion,
  leerPlan,
  Pendiente,
  PlanImportado,
  resolverPendientes,
} from '../../ai/plan-importado';
import { Compartido } from '../../ai/plan-compartido';
import { crearPrompt, datosDePerfil, DatosPrompt } from '../../ai/prompt-plan';
import { Ejercicio } from '../../core/ejercicio';
import { fechaLocal } from '../../core/fecha';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { PerfilRepository } from '../../data/perfil.repository';
import { PlanesRepository, ResumenPlan } from '../../data/planes.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { copiar } from '../../platform/portapapeles';
import { TEXTOS } from '../../textos';
import { SelectorEjercicio } from '../compartido/selector-ejercicio';
import { FormularioEjercicio } from '../ejercicios/formulario-ejercicio';
import { VistaPlan } from './vista-plan';
import { CompartirCodigo } from './compartir-codigo';

type Valor = string | number | null | undefined;

/** Qué pendiente se está resolviendo y cómo. */
interface Resolucion {
  pendiente: Pendiente;
  modo: 'elegir' | 'crear';
}

/** Pide un plan a un chat de IA por copiar y pegar, y muestra la respuesta antes de guardarla. */
@Component({
  selector: 'app-importar-plan',
  imports: [
    CompartirCodigo,
    FormularioEjercicio,
    IonAlert,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonModal,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonTitle,
    IonToolbar,
    SelectorEjercicio,
    VistaPlan,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/plan" />
        </ion-buttons>
        <ion-title>{{ vista() ? textos.vistaPrevia : textos.titulo }}</ion-title>
      </ion-toolbar>
      @if (!vista()) {
        <ion-toolbar>
          <ion-segment [value]="pestana()" (ionChange)="elegirPestana($event.detail.value)">
            <ion-segment-button value="ia">
              <ion-label>{{ textos.conIa }}</ion-label>
            </ion-segment-button>
            <ion-segment-button value="codigo">
              <ion-label>{{ textos.compartir }}</ion-label>
            </ion-segment-button>
          </ion-segment>
        </ion-toolbar>
      }
    </ion-header>

    <ion-content>
      @if (errorCarga()) {
        <div class="flex flex-col items-center gap-3 p-6 text-center">
          <p>{{ textos.errorCarga }}</p>
          <ion-button (click)="cargar()">{{ textos.reintentar }}</ion-button>
        </div>
      } @else if (vista(); as plan) {
        <h2 class="px-4 pt-3 text-lg font-bold">{{ plan.nombre }}</h2>

        @if (plan.pendientes.length > 0) {
          <ion-list>
            <ion-list-header>
              <ion-label>{{ textos.sinAsociar }}</ion-label>
            </ion-list-header>
            @for (pendiente of plan.pendientes; track pendiente.clave) {
              <ion-item lines="none">
                <ion-label class="ion-text-wrap">
                  <h2>{{ pendiente.nombre }}</h2>
                  <p>{{ asignado(pendiente) }}</p>
                </ion-label>
              </ion-item>
              <ion-item>
                <ion-button fill="clear" (click)="resolver(pendiente, 'elegir')">
                  {{ textos.elegirExistente }}
                </ion-button>
                <ion-button fill="clear" (click)="resolver(pendiente, 'crear')">
                  {{ textos.crearPropio }}
                </ion-button>
              </ion-item>
            }
          </ion-list>
        }

        <app-vista-plan [contenido]="contenido()!" [ejercicios]="porId()" />

        @if (esRutina()) {
          <ion-list>
            <ion-item>
              <ion-select
                interface="action-sheet"
                [cancelText]="textos.cancelar"
                [label]="textos.guardarEn"
                [value]="destino()"
                (ionChange)="destino.set($event.detail.value)"
              >
                <ion-select-option [value]="null">{{ textos.planNuevo }}</ion-select-option>
                @for (opcion of planesDestino(); track opcion.id) {
                  <ion-select-option [value]="opcion.id">{{ opcion.nombre }}</ion-select-option>
                }
              </ion-select>
            </ion-item>
          </ion-list>
        }

        <div class="flex flex-col gap-2 p-4">
          @if (faltan() > 0) {
            <p class="text-sm opacity-70">{{ textos.faltan(faltan()) }}</p>
          }
          @if (errorGuardar()) {
            <p class="text-sm text-(--ion-color-danger)" role="alert">{{ textos.errorGuardar }}</p>
          }
          <ion-button expand="block" [disabled]="faltan() > 0 || ocupado()" (click)="aceptar()">
            {{ textos.aceptar }}
          </ion-button>
          <ion-button
            expand="block"
            fill="outline"
            color="danger"
            [disabled]="ocupado()"
            (click)="confirmandoRechazar.set(true)"
          >
            {{ textos.rechazar }}
          </ion-button>
        </div>
      } @else if (ejercicios() !== null && pestana() === 'codigo') {
        <app-compartir-codigo [ejercicios]="ejercicios()!" (cargado)="previsualizar($event)" />
      } @else if (ejercicios() !== null) {
        <p class="px-4 pt-3 text-sm opacity-70">{{ textos.explicacion }}</p>
        <ion-list>
          @for (campo of campos; track campo.clave) {
            <ion-item>
              <ion-input
                labelPlacement="stacked"
                [inputmode]="campo.teclado ?? 'text'"
                [autocapitalize]="'sentences'"
                [label]="textos.campos[campo.clave]"
                [value]="datos()[campo.clave]"
                (ionInput)="escribirDato(campo.clave, $event.detail.value)"
              />
            </ion-item>
          }
        </ion-list>

        <div class="flex flex-col gap-2 p-4">
          @if (conDatosDeSalud()) {
            <p class="text-sm font-bold">{{ textos.avisoSalud }}</p>
          }
          <ion-button expand="block" (click)="copiarPrompt()">{{ textos.copiar }}</ion-button>
          @if (copiado() === true) {
            <p class="text-sm" role="status">{{ textos.copiado }}</p>
          } @else if (copiado() === false) {
            <p class="text-sm" role="alert">{{ textos.copiarAMano }}</p>
          }
        </div>
        @if (manual(); as texto) {
          <ion-item>
            <ion-textarea
              readonly
              [rows]="8"
              [attr.aria-label]="textos.textoACopiar"
              [value]="texto"
            />
          </ion-item>
        }

        <ion-list>
          <ion-item>
            <ion-textarea
              labelPlacement="stacked"
              [rows]="8"
              [label]="textos.respuesta"
              [value]="respuesta()"
              (ionInput)="escribirRespuesta($event.detail.value)"
            />
          </ion-item>
        </ion-list>

        @if (errores().length > 0) {
          <div class="px-4 text-sm text-(--ion-color-danger)" role="alert">
            <ul class="list-disc pl-4">
              @for (error of errores(); track $index) {
                <li>{{ textoError(error) }}</li>
              }
            </ul>
          </div>
          <div class="px-4">
            <ion-button fill="clear" (click)="copiarErrores()">{{
              textos.copiarErrores
            }}</ion-button>
          </div>
        }

        <div class="p-4">
          <ion-button expand="block" [disabled]="respuesta().trim() === ''" (click)="revisar()">
            {{ textos.revisar }}
          </ion-button>
        </div>
      }

      <ion-modal [isOpen]="resolucion() !== null" (didDismiss)="resolucion.set(null)">
        <ng-template>
          @if (resolucion(); as actual) {
            @if (actual.modo === 'elegir') {
              <app-selector-ejercicio
                (elegido)="asignar($event.id)"
                (cerrar)="resolucion.set(null)"
              />
            } @else {
              <app-formulario-ejercicio
                [ejercicio]="null"
                [existentes]="ejercicios()!"
                [inicial]="datosNuevos(actual.pendiente)"
                (cambiado)="asignar($event)"
                (cerrar)="resolucion.set(null)"
              />
            }
          }
        </ng-template>
      </ion-modal>

      <ion-alert
        [isOpen]="confirmandoRechazar()"
        [header]="textos.confirmarRechazar"
        [buttons]="botonesRechazar"
        (didDismiss)="confirmandoRechazar.set(false)"
      />
    </ion-content>
  `,
})
export class ImportarPlan {
  private readonly planes = inject(PlanesRepository);
  private readonly repositorio = inject(EjerciciosRepository);
  private readonly perfiles = inject(PerfilRepository);
  private readonly sesiones = inject(SesionesRepository);
  private readonly navegacion = inject(NavController);
  protected readonly textos = TEXTOS.importar;

  protected readonly campos: readonly {
    clave: keyof DatosPrompt;
    teclado?: 'numeric' | 'decimal';
  }[] = [
    { clave: 'edad', teclado: 'numeric' },
    { clave: 'altura', teclado: 'decimal' },
    { clave: 'peso', teclado: 'decimal' },
    { clave: 'objetivo' },
    { clave: 'nivel' },
    { clave: 'experiencia' },
    { clave: 'dias', teclado: 'numeric' },
    { clave: 'minutos', teclado: 'numeric' },
    { clave: 'equipamiento' },
    { clave: 'actividades' },
    { clave: 'lesiones' },
    { clave: 'condiciones' },
  ];

  protected readonly pestana = signal<'ia' | 'codigo'>('ia');
  /** Si la vista previa viene de un código de rutina. */
  protected readonly esRutina = signal(false);
  protected readonly planesDestino = signal<ResumenPlan[]>([]);
  /** El plan al que se agrega la rutina; `null` crea uno nuevo. */
  protected readonly destino = signal<string | null>(null);
  private propios: Compartido['propios'] = new Map();

  protected readonly datos = signal<DatosPrompt>(datosDePerfil(null, null, fechaLocal()));
  protected readonly conDatosDeSalud = computed(() => {
    const { altura, peso, lesiones, condiciones } = this.datos();
    return [altura, peso, lesiones, condiciones].some((dato) => dato.trim() !== '');
  });
  /** Los que se pueden elegir; `null` mientras carga. */
  protected readonly ejercicios = signal<Ejercicio[] | null>(null);
  protected readonly errorCarga = signal(false);
  protected readonly copiado = signal<boolean | null>(null);
  /** El texto a copiar a mano, si el sistema no dejó hacerlo. */
  protected readonly manual = signal<string | null>(null);
  protected readonly respuesta = signal('');
  protected readonly errores = signal<ErrorImportacion[]>([]);
  protected readonly vista = signal<PlanImportado | null>(null);
  protected readonly resolucion = signal<Resolucion | null>(null);
  private readonly elegidos = signal<ReadonlyMap<string, string>>(new Map());
  protected readonly ocupado = signal(false);
  protected readonly errorGuardar = signal(false);
  protected readonly confirmandoRechazar = signal(false);

  protected readonly porId = computed(
    () => new Map((this.ejercicios() ?? []).map((e) => [e.id, e])),
  );
  protected readonly contenido = computed(() => {
    const plan = this.vista();
    return plan && resolverPendientes(plan.contenido, this.elegidos());
  });
  protected readonly faltan = computed(
    () => this.vista()?.pendientes.filter((p) => !this.elegidos().has(p.clave)).length ?? 0,
  );

  protected readonly botonesRechazar = [
    { text: TEXTOS.importar.cancelar, role: 'cancel' },
    { text: TEXTOS.importar.rechazar, role: 'destructive', handler: () => this.rechazar() },
  ];

  constructor() {
    // El formulario se muestra cuando ya tiene los datos, para no pisar lo que se escriba.
    void this.rellenar().then(() => this.cargar());
  }

  private async rellenar(): Promise<void> {
    try {
      const [perfil, peso] = await Promise.all([
        this.perfiles.obtener(),
        this.sesiones.ultimoPesoCorporal(),
      ]);
      this.datos.set(datosDePerfil(perfil, peso, fechaLocal()));
    } catch (error) {
      // En blanco también sirve.
      console.error('No se pudo cargar el perfil', error);
    }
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

  protected escribirDato(campo: keyof DatosPrompt, valor: Valor): void {
    this.datos.update((datos) => ({ ...datos, [campo]: String(valor ?? '') }));
    this.copiado.set(null);
    this.manual.set(null);
  }

  protected async copiarPrompt(): Promise<void> {
    await this.copiarTexto(crearPrompt(this.datos(), this.ejercicios()!));
  }

  protected async copiarErrores(): Promise<void> {
    const errores = this.errores().map((e) => `- ${this.textoError(e)}`);
    await this.copiarTexto([this.textos.pedirCorreccion, ...errores].join('\n'));
  }

  private async copiarTexto(texto: string): Promise<void> {
    const copiado = await copiar(texto);
    this.copiado.set(copiado);
    this.manual.set(copiado ? null : texto);
  }

  protected escribirRespuesta(valor: Valor): void {
    this.respuesta.set(String(valor ?? ''));
    this.errores.set([]);
  }

  protected revisar(): void {
    const resultado = leerPlan(this.respuesta(), this.ejercicios()!);
    if ('errores' in resultado) {
      this.errores.set(resultado.errores);
      return;
    }
    this.errores.set([]);
    this.mostrar(resultado.plan);
  }

  protected elegirPestana(valor: unknown): void {
    this.pestana.set(valor === 'codigo' ? 'codigo' : 'ia');
  }

  protected async previsualizar({ tipo, plan, propios }: Compartido): Promise<void> {
    if (tipo === 'rutina') {
      try {
        this.planesDestino.set(await this.planes.listar());
      } catch (error) {
        // Sin la lista, la rutina todavía se puede guardar en un plan nuevo.
        console.error('No se pudieron cargar los planes', error);
        this.planesDestino.set([]);
      }
    }
    this.mostrar(plan, tipo === 'rutina', propios);
  }

  private mostrar(
    plan: PlanImportado,
    esRutina = false,
    propios: Compartido['propios'] = new Map(),
  ): void {
    this.propios = propios;
    this.esRutina.set(esRutina);
    this.destino.set(null);
    this.elegidos.set(new Map());
    this.errorGuardar.set(false);
    this.vista.set(plan);
  }

  protected datosNuevos({ clave, nombre }: Pendiente) {
    return this.propios.get(clave) ?? { nombre };
  }

  protected textoError({ clave, rutina, ejercicio }: ErrorImportacion): string {
    const lugar = [
      typeof rutina === 'number' ? `${TEXTOS.plan.rutina} ${rutina}` : rutina,
      ejercicio === undefined ? undefined : this.textos.ejercicio(ejercicio),
    ]
      .filter((parte) => parte !== undefined)
      .join(', ');
    const mensaje = this.textos.errores[clave];
    return lugar ? `${lugar}: ${mensaje}` : mensaje;
  }

  protected resolver(pendiente: Pendiente, modo: Resolucion['modo']): void {
    this.resolucion.set({ pendiente, modo });
  }

  protected async asignar(ejercicioId: string): Promise<void> {
    const { pendiente } = this.resolucion()!;
    this.resolucion.set(null);
    // Puede ser uno recién creado.
    await this.cargar();
    this.elegidos.update((elegidos) => new Map(elegidos).set(pendiente.clave, ejercicioId));
  }

  protected asignado({ clave }: Pendiente): string {
    const id = this.elegidos().get(clave);
    const ejercicio = id === undefined ? undefined : this.porId().get(id);
    return ejercicio ? this.textos.seUsa(ejercicio.nombre) : this.textos.porElegir;
  }

  private rechazar(): void {
    this.vista.set(null);
    this.respuesta.set('');
  }

  /** Como plan nuevo, o agregando la rutina al final del plan elegido. */
  private async guardar(): Promise<string> {
    const nuevo = this.contenido()!;
    const destino = this.destino();
    if (destino === null) {
      return this.planes.guardar({ nombre: this.vista()!.nombre, contenido: nuevo });
    }
    const plan = await this.planes.obtener(destino);
    if (!plan) {
      throw new Error('El plan elegido ya no existe');
    }
    const rutinas = [...plan.contenido.rutinas, ...nuevo.rutinas];
    return this.planes.guardar({
      id: plan.id,
      nombre: plan.nombre,
      contenido: { ...plan.contenido, rutinas },
    });
  }

  protected async aceptar(): Promise<void> {
    if (this.ocupado() || this.faltan() > 0) {
      return;
    }
    this.ocupado.set(true);
    this.errorGuardar.set(false);
    try {
      const id = await this.guardar();
      await this.navegacion.navigateForward(['/plan', id], { replaceUrl: true });
    } catch (error) {
      console.error('No se pudo guardar el plan', error);
      this.errorGuardar.set(true);
      this.ocupado.set(false);
    }
  }
}
