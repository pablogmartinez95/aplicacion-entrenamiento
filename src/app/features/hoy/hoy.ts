import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import { IonBadge } from '@ionic/angular/ion-badge';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonModal } from '@ionic/angular/ion-modal';
import { IonRouterLink } from '@ionic/angular/ion-router-link';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { NavController } from '@ionic/angular/nav-controller';
import { addIcons } from 'ionicons';
import { settingsOutline } from 'ionicons/icons';
import { ultimoEquipo } from '../../core/comparacion';
import { Ejercicio } from '../../core/ejercicio';
import { diaDeLaSemana, fechaLocal } from '../../core/fecha';
import { planEnFecha, Rutina } from '../../core/plan';
import { RegistroDiario } from '../../core/registro';
import { prepararSesion, SesionGuardada } from '../../core/sesion';
import { EjerciciosRepository } from '../../data/ejercicios.repository';
import { Plan, PlanesRepository } from '../../data/planes.repository';
import { RegistrosRepository } from '../../data/registros.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { TEXTOS } from '../../textos';
import { PedirPeso } from '../compartido/pedir-peso';
import { VistaRutina } from '../plan/vista-rutina';
import { resumenRegistro } from '../registro/formato';
import { FormularioRegistro } from '../registro/formulario-registro';

@Component({
  selector: 'app-hoy',
  imports: [
    FormularioRegistro,
    IonBadge,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonModal,
    IonRouterLink,
    IonTitle,
    IonToolbar,
    NgTemplateOutlet,
    PedirPeso,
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
      @if (enCurso(); as sesion) {
        <div class="flex items-center justify-between gap-2 px-4 pt-3">
          <div>
            <p class="text-sm opacity-70">{{ textos.enCurso }}</p>
            <p class="font-bold">{{ sesion.rutinaNombre }}</p>
          </div>
          <ion-button (click)="abrir(sesion.id)">{{ textos.continuar }}</ion-button>
        </div>
      }
      @if (error(); as mensaje) {
        <p class="px-4 pt-3 text-sm text-(--ion-color-danger)" role="alert">{{ mensaje }}</p>
      }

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
            <span class="opacity-70">{{ textos.semana(hoy.semana, hoy.totalSemanas) }}</span>
          }
          @if (hoy.descarga) {
            <ion-badge color="warning">{{ textos.descarga }}</ion-badge>
          }
        </div>
        @for (rutina of hoy.delDia; track rutina.clave) {
          <ng-container *ngTemplateOutlet="bloque; context: { $implicit: rutina }" />
        } @empty {
          <p class="p-6 text-center opacity-70">{{ textos.sinRutina }}</p>
        }

        <div class="p-4">
          <ion-button expand="block" fill="clear" (click)="verOtras.set(!verOtras())">
            {{ verOtras() ? textos.ocultarOtras : textos.otraRutina }}
          </ion-button>
        </div>
        @if (verOtras()) {
          @for (rutina of hoy.otras; track rutina.clave) {
            <ng-container *ngTemplateOutlet="bloque; context: { $implicit: rutina }" />
          } @empty {
            <p class="px-4 text-center opacity-70">{{ textos.sinOtras }}</p>
          }
        }
      }

      <section class="flex items-start justify-between gap-2 px-4 py-4">
        <div class="min-w-0">
          <h2 class="font-bold">{{ textosRegistro.titulo }}</h2>
          @if (errorRegistro()) {
            <p class="text-sm text-(--ion-color-danger)" role="alert">
              {{ textosRegistro.errorCarga }}
            </p>
          } @else if (registro() !== undefined) {
            <p class="text-sm break-words opacity-70">
              {{ resumenDeHoy() || textosRegistro.sinDatos }}
            </p>
          }
        </div>
        <ion-button fill="outline" (click)="registrando.set(true)">
          {{ resumenDeHoy() ? textosRegistro.editar : textosRegistro.anotar }}
        </ion-button>
      </section>

      <ion-modal [isOpen]="registrando()" (didDismiss)="registrando.set(false)">
        <ng-template>
          <app-formulario-registro
            [fechaInicial]="fecha()"
            (guardado)="registrando.set(false)"
            (cerrar)="registrando.set(false)"
          />
        </ng-template>
      </ion-modal>

      <ng-template #bloque let-rutina>
        <app-vista-rutina [rutina]="rutina" [ejercicios]="ejercicios()" />
        <div class="flex items-center gap-2 px-4 pb-2">
          @if (hechas().has(rutina.clave)) {
            <ion-badge color="success">{{ textos.hecha }}</ion-badge>
          }
          <ion-button
            class="grow"
            [disabled]="!!enCurso() || ocupado() || rutina.ejercicios.length === 0"
            (click)="empezar(rutina)"
          >
            {{ textos.empezar }}
          </ion-button>
        </div>
      </ng-template>

      <app-pedir-peso
        [abierto]="porEmpezar() !== null"
        [sugerido]="pesoSugerido()"
        [textoAceptar]="textos.empezar"
        (respondido)="iniciar($event)"
        (cancelado)="porEmpezar.set(null)"
      />
    </ion-content>
  `,
})
export class Hoy {
  private readonly planes = inject(PlanesRepository);
  private readonly ejerciciosRepository = inject(EjerciciosRepository);
  private readonly sesiones = inject(SesionesRepository);
  private readonly registros = inject(RegistrosRepository);
  private readonly navegacion = inject(NavController);
  protected readonly textos = TEXTOS.hoy;
  protected readonly tituloAjustes = TEXTOS.ajustes.titulo;
  protected readonly textosRegistro = TEXTOS.registro;

  /** El plan activo: `undefined` mientras carga; `null` si no hay. */
  protected readonly plan = signal<Plan | null | undefined>(undefined);
  protected readonly ejercicios = signal<ReadonlyMap<string, Ejercicio>>(new Map());
  protected readonly enCurso = signal<SesionGuardada | null>(null);
  /** Claves de las rutinas ya hechas hoy. */
  protected readonly hechas = signal<ReadonlySet<string>>(new Set());
  protected readonly errorCarga = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly verOtras = signal(false);
  /** La rutina que espera la respuesta sobre el peso corporal. */
  protected readonly porEmpezar = signal<Rutina | null>(null);
  protected readonly pesoSugerido = signal<number | null>(null);
  protected readonly fecha = signal(fechaLocal());
  /** El registro de hoy: `undefined` mientras carga; `null` si no hay. */
  protected readonly registro = signal<RegistroDiario | null | undefined>(undefined);
  protected readonly errorRegistro = signal(false);
  protected readonly registrando = signal(false);
  protected readonly resumenDeHoy = computed(() => {
    const registro = this.registro();
    return registro ? resumenRegistro(registro) : '';
  });

  protected readonly dia = computed(() => {
    const plan = this.plan();
    if (!plan) {
      return null;
    }
    const enFecha = planEnFecha(plan.contenido, plan.fechaActivacion!, this.fecha());
    const dia = diaDeLaSemana(this.fecha());
    return {
      ...enFecha,
      delDia: enFecha.rutinas.filter((r) => r.dia === dia),
      otras: enFecha.rutinas.filter((r) => r.dia !== dia),
    };
  });

  constructor() {
    addIcons({ settingsOutline });
    effect(() => {
      this.planes.cambios();
      this.sesiones.cambios();
      this.registros.cambios();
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
    const fecha = fechaLocal();
    this.fecha.set(fecha);
    // Aparte: si falla, la rutina se muestra igual.
    void this.cargarRegistro(fecha);
    try {
      const [plan, todos, enCurso, hechas] = await Promise.all([
        this.planes.obtenerActivo(),
        this.ejerciciosRepository.listarTodos(),
        this.sesiones.enCurso(),
        this.sesiones.rutinasHechas(fecha),
      ]);
      this.ejercicios.set(new Map(todos.map((e) => [e.id, e])));
      this.enCurso.set(enCurso);
      this.hechas.set(new Set(hechas));
      this.plan.set(plan);
      this.errorCarga.set(false);
    } catch (error) {
      console.error('No se pudo cargar la rutina', error);
      this.errorCarga.set(true);
    }
  }

  private async cargarRegistro(fecha: string): Promise<void> {
    try {
      this.registro.set(await this.registros.obtener(fecha));
      this.errorRegistro.set(false);
    } catch (error) {
      console.error('No se pudo cargar el registro diario', error);
      this.errorRegistro.set(true);
    }
  }

  protected abrir(sesionId: string): void {
    void this.navegacion.navigateForward(['/sesion', sesionId]);
  }

  protected async empezar(rutina: Rutina): Promise<void> {
    this.error.set(null);
    // Si cambió el día con la pantalla abierta, primero se muestra lo de hoy.
    if (fechaLocal() !== this.fecha()) {
      await this.cargar();
      return;
    }
    const corporal = rutina.ejercicios.some(
      (e) => this.ejercicios().get(e.ejercicioId)?.tipo === 'corporal',
    );
    this.porEmpezar.set(null);
    if (corporal) {
      this.pesoSugerido.set(await this.sesiones.ultimoPesoCorporal().catch(() => null));
      this.porEmpezar.set(rutina);
    } else {
      await this.crear(rutina, null);
    }
  }

  protected async iniciar(pesoCorporalKg: number | null): Promise<void> {
    const rutina = this.porEmpezar();
    this.porEmpezar.set(null);
    if (rutina) {
      await this.crear(rutina, pesoCorporalKg);
    }
  }

  private async crear(rutina: Rutina, pesoCorporalKg: number | null): Promise<void> {
    if (this.ocupado()) {
      return;
    }
    this.ocupado.set(true);
    try {
      const plan = this.plan()!;
      const { semana, descarga } = this.dia()!;
      const sesion = prepararSesion({
        planId: plan.id,
        progresion: plan.contenido.progresion,
        rutina,
        semana,
        descarga,
        fecha: this.fecha(),
        inicio: new Date().toISOString(),
        pesoCorporalKg,
        tipoDe: (id) => this.ejercicios().get(id)!.tipo,
      });
      // Cada ejercicio llega con el equipo de la última vez.
      const anteriores = await this.sesiones.anteriores([
        ...new Set(sesion.ejercicios.map((e) => e.ejercicioId)),
      ]);
      sesion.ejercicios = sesion.ejercicios.map((e) => ({
        ...e,
        equipoId: ultimoEquipo(anteriores, e, { rutinaId: sesion.rutinaId }),
      }));
      await this.sesiones.iniciar(sesion);
      this.verOtras.set(false);
      this.abrir(sesion.id);
    } catch (error) {
      console.error('No se pudo empezar la sesión', error);
      this.error.set(this.textos.errorEmpezar);
    } finally {
      this.ocupado.set(false);
    }
  }
}
