import { Component, inject, input, output, signal } from '@angular/core';
import { IonButton } from '@ionic/angular/ion-button';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonListHeader } from '@ionic/angular/ion-list-header';
import { IonSelect } from '@ionic/angular/ion-select';
import { IonSelectOption } from '@ionic/angular/ion-select-option';
import { IonTextarea } from '@ionic/angular/ion-textarea';
import { Compartido, crearCodigo, ErrorCodigo, leerCodigo } from '../../ai/plan-compartido';
import { Ejercicio } from '../../core/ejercicio';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { Plan, PlanesRepository, ResumenPlan } from '../../data/planes.repository';
import { copiar } from '../../platform/portapapeles';
import { TEXTOS } from '../../textos';

/** Cargar el código que mandó otra persona, o generar uno de lo propio. */
@Component({
  selector: 'app-compartir-codigo',
  imports: [
    IonButton,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonSelect,
    IonSelectOption,
    IonTextarea,
  ],
  template: `
    <ion-list>
      <ion-list-header>
        <ion-label class="font-bold">{{ textos.cargar }}</ion-label>
      </ion-list-header>
      <ion-item>
        <ion-textarea
          labelPlacement="stacked"
          [rows]="5"
          [label]="textos.pegar"
          [value]="pegado()"
          (ionInput)="escribir($event.detail.value)"
        />
      </ion-item>
    </ion-list>
    @if (errorCodigo(); as clave) {
      <p class="px-4 text-sm text-(--ion-color-danger)" role="alert">{{ textos.errores[clave] }}</p>
    }
    <div class="p-4">
      <ion-button expand="block" [disabled]="pegado().trim() === ''" (click)="revisar()">
        {{ textos.revisar }}
      </ion-button>
    </div>

    <ion-list>
      <ion-list-header>
        <ion-label class="font-bold">{{ textos.compartir }}</ion-label>
      </ion-list-header>
      @if (planes()?.length === 0) {
        <p class="px-4 text-sm opacity-70">{{ textos.sinPlanes }}</p>
      } @else if (planes()) {
        <ion-item>
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [label]="textos.plan"
            [placeholder]="textos.elegir"
            (ionChange)="elegirPlan($event.detail.value)"
          >
            @for (opcion of planes(); track opcion.id) {
              <ion-select-option [value]="opcion.id">{{ opcion.nombre }}</ion-select-option>
            }
          </ion-select>
        </ion-item>
        @if (plan(); as actual) {
          <ion-item>
            <ion-select
              interface="action-sheet"
              [cancelText]="textos.cancelar"
              [label]="textos.queCompartir"
              [value]="parte()"
              (ionChange)="elegirParte($event.detail.value)"
            >
              <ion-select-option [value]="null">{{ textos.planEntero }}</ion-select-option>
              @for (rutina of actual.contenido.rutinas; track rutina.clave) {
                <ion-select-option [value]="rutina.clave">
                  {{ textos.soloRutina(rutina.nombre) }}
                </ion-select-option>
              }
            </ion-select>
          </ion-item>
        }
      }
    </ion-list>

    @if (errorCompartir(); as mensaje) {
      <p class="px-4 text-sm text-(--ion-color-danger)" role="alert">{{ mensaje }}</p>
    }
    @if (plan()) {
      <div class="flex flex-col gap-2 p-4">
        <ion-button expand="block" (click)="copiarCodigo()">{{ textos.copiar }}</ion-button>
        @if (copiado() === true) {
          <p class="text-sm" role="status">{{ textos.copiado }}</p>
        } @else if (copiado() === false) {
          <p class="text-sm" role="alert">{{ textos.copiarAMano }}</p>
        }
      </div>
      @if (codigo(); as texto) {
        <ion-item>
          <ion-textarea readonly [rows]="4" [attr.aria-label]="textos.codigo" [value]="texto" />
        </ion-item>
      }
    }
  `,
})
export class CompartirCodigo {
  private readonly planesRepository = inject(PlanesRepository);
  private readonly ejerciciosRepository = inject(EjerciciosRepository);
  protected readonly textos = TEXTOS.compartir;

  /** Los que se pueden asociar al cargar un código. */
  readonly ejercicios = input.required<Ejercicio[]>();
  readonly cargado = output<Compartido>();

  protected readonly pegado = signal('');
  protected readonly errorCodigo = signal<ErrorCodigo | null>(null);
  protected readonly planes = signal<ResumenPlan[] | null>(null);
  protected readonly plan = signal<Plan | null>(null);
  /** La clave de la rutina a compartir; `null` es el plan entero. */
  protected readonly parte = signal<string | null>(null);
  protected readonly codigo = signal<string | null>(null);
  protected readonly copiado = signal<boolean | null>(null);
  protected readonly errorCompartir = signal<string | null>(null);

  constructor() {
    void this.cargarPlanes();
  }

  private async cargarPlanes(): Promise<void> {
    try {
      this.planes.set(await this.planesRepository.listar());
    } catch (error) {
      console.error('No se pudieron cargar los planes', error);
      this.errorCompartir.set(this.textos.errorPlanes);
    }
  }

  protected escribir(valor: string | null | undefined): void {
    this.pegado.set(valor ?? '');
    this.errorCodigo.set(null);
  }

  protected async revisar(): Promise<void> {
    const resultado = await leerCodigo(this.pegado(), this.ejercicios());
    if ('error' in resultado) {
      this.errorCodigo.set(resultado.error);
    } else {
      this.cargado.emit(resultado);
    }
  }

  protected async elegirPlan(id: string): Promise<void> {
    this.limpiar();
    this.parte.set(null);
    this.plan.set(null);
    try {
      this.plan.set(await this.planesRepository.obtener(id));
    } catch (error) {
      console.error('No se pudo cargar el plan', error);
      this.errorCompartir.set(this.textos.errorPlanes);
    }
  }

  protected elegirParte(clave: string | null): void {
    this.limpiar();
    this.parte.set(clave);
  }

  private limpiar(): void {
    this.codigo.set(null);
    this.copiado.set(null);
    this.errorCompartir.set(null);
  }

  protected async copiarCodigo(): Promise<void> {
    this.limpiar();
    const { nombre, contenido } = this.plan()!;
    const rutina = contenido.rutinas.find((r) => r.clave === this.parte());
    try {
      const todos = await this.ejerciciosRepository.listarTodos();
      const codigo = rutina
        ? await crearCodigo(
            'rutina',
            rutina.nombre,
            { ...contenido, ciclo: null, rutinas: [rutina] },
            todos,
          )
        : await crearCodigo('plan', nombre, contenido, todos);
      if (codigo === null) {
        this.errorCompartir.set(this.textos.incompleto);
        return;
      }
      this.codigo.set(codigo);
      this.copiado.set(await copiar(codigo));
    } catch (error) {
      console.error('No se pudo generar el código', error);
      this.errorCompartir.set(this.textos.errorGenerar);
    }
  }
}
