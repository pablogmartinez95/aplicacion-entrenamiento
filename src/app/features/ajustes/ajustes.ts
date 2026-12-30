import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonAlert } from '@ionic/angular/ion-alert';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonRouterLink } from '@ionic/angular/ion-router-link';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToggle } from '@ionic/angular/ion-toggle';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { AjustesAvisos, horaValida } from '../../core/avisos';
import { fechaLocal } from '../../core/fecha';
import { AjustesRepository } from '../../data/ajustes.repository';
import { Copia } from '../../data/copia-datos';
import { CopiasRepository } from '../../data/copias.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { Archivos, CopiaPrevia } from '../../platform/archivos';
import { Notificaciones } from '../../platform/notificaciones';
import { TEXTOS } from '../../textos';
import { textoFecha } from '../compartido/fechas';
import { TemporizadorDescanso } from '../sesion/descanso';
import { cambiarAviso } from './activar-aviso';
import { reemplazarConCopia } from './reemplazo';

/** La copia que espera confirmación. */
interface Pendiente {
  copia: Copia;
  detalle: string;
}

@Component({
  selector: 'app-ajustes',
  imports: [
    IonAlert,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonRouterLink,
    IonSpinner,
    IonTitle,
    IonToggle,
    IonToolbar,
    RouterLink,
  ],
  host: {
    class: 'flex h-full flex-col',
    // Los permisos se cambian fuera de la app.
    '(document:visibilitychange)': 'leerPermisos()',
  },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/hoy" />
        </ion-buttons>
        <ion-title>{{ textos.titulo }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="p-4">
        <ion-button expand="block" fill="outline" routerLink="/perfil">
          {{ textos.perfil }}
        </ion-button>
      </div>

      @if (notificaciones.disponible && avisos(); as actuales) {
        <section class="flex flex-col gap-3 p-4">
          <h2 class="text-lg font-bold">{{ textos.avisos }}</h2>
          <ion-toggle
            justify="space-between"
            [checked]="actuales.descanso"
            (ionChange)="alternar('descanso', $event)"
          >
            {{ textos.avisoDescanso }}
          </ion-toggle>
          <ion-toggle
            justify="space-between"
            [checked]="actuales.entrenamiento"
            (ionChange)="alternar('entrenamiento', $event)"
          >
            {{ textos.avisoEntrenamiento }}
          </ion-toggle>
          @if (actuales.entrenamiento) {
            <label class="flex items-center justify-between gap-3">
              {{ textos.horaAviso }}
              <input
                #hora
                type="time"
                class="rounded border px-2 py-1"
                [value]="actuales.hora"
                (change)="cambiarHora(hora.value)"
              />
            </label>
          }
          @if (faltaPermiso()) {
            <p class="text-sm text-(--ion-color-danger)" role="alert">{{ textos.sinPermiso }}</p>
          } @else if (actuales.descanso && !exactas()) {
            <p class="text-sm opacity-70">{{ textos.puedeTardar }}</p>
            <ion-button expand="block" fill="outline" (click)="permitirAlarmas()">
              {{ textos.permitirAlarmas }}
            </ion-button>
          }
          @if (errorAvisos()) {
            <p class="text-sm text-(--ion-color-danger)" role="alert">{{ textos.errorAvisos }}</p>
          }
        </section>
      }

      <section class="flex flex-col gap-3 p-4">
        <h2 class="text-lg font-bold">{{ textos.datos }}</h2>
        @if (error(); as mensaje) {
          <p class="text-sm text-(--ion-color-danger)" role="alert">{{ mensaje }}</p>
        }

        <p class="text-sm opacity-70">{{ textos.explicacionExportar }}</p>
        <ion-button expand="block" [disabled]="ocupado()" (click)="exportar()">
          {{ textos.exportar }}
        </ion-button>

        <p class="mt-3 text-sm opacity-70">{{ textos.explicacionImportar }}</p>
        <ion-button expand="block" fill="outline" [disabled]="ocupado()" (click)="selector.click()">
          {{ textos.importar }}
        </ion-button>
        <!-- Sin filtrar por extensión: Drive no siempre informa el tipo. -->
        <input #selector type="file" class="hidden" (change)="elegir(selector)" />

        @if (previa(); as copia) {
          <p class="mt-3 text-sm opacity-70">{{ textos.copiaPrevia(momento(copia.fecha)) }}</p>
          <ion-button expand="block" fill="clear" [disabled]="ocupado()" (click)="restaurar()">
            {{ textos.restaurar }}
          </ion-button>
        }

        @if (ocupado()) {
          <ion-spinner class="self-center" [attr.aria-label]="textos.trabajando" />
        }
      </section>

      <ion-alert
        [isOpen]="explicandoAlarmas()"
        [header]="textos.explicarAlarmasTitulo"
        [message]="textos.explicarAlarmas"
        [buttons]="botonesAlarmas"
        (didDismiss)="explicandoAlarmas.set(false)"
      />
      <ion-alert
        [isOpen]="pendiente() !== null"
        [header]="textos.confirmar"
        [message]="pendiente()?.detalle"
        [buttons]="botonesConfirmar()"
        (didDismiss)="pendiente.set(null)"
      />
      <ion-alert
        [isOpen]="terminado()"
        [header]="textos.importado"
        [backdropDismiss]="false"
        [buttons]="[textos.aceptar]"
        (didDismiss)="recargar()"
      />
    </ion-content>
  `,
})
export class Ajustes {
  private readonly copias = inject(CopiasRepository);
  private readonly sesiones = inject(SesionesRepository);
  private readonly archivos = inject(Archivos);
  private readonly ajustes = inject(AjustesRepository);
  private readonly temporizador = inject(TemporizadorDescanso);
  protected readonly notificaciones = inject(Notificaciones);
  protected readonly textos = TEXTOS.ajustes;

  protected readonly ocupado = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly previa = signal<CopiaPrevia | null>(null);
  protected readonly pendiente = signal<Pendiente | null>(null);
  protected readonly terminado = signal(false);

  protected readonly avisos = signal<AjustesAvisos | null>(null);
  private readonly permiso = signal(true);
  protected readonly exactas = signal(true);
  /** Se negó el permiso al intentar encender un aviso. */
  private readonly rechazado = signal(false);
  protected readonly errorAvisos = signal(false);
  protected readonly explicandoAlarmas = signal(false);
  protected readonly faltaPermiso = computed(() => {
    const avisos = this.avisos();
    return !this.permiso() && (this.rechazado() || !!avisos?.descanso || !!avisos?.entrenamiento);
  });
  protected readonly botonesAlarmas = [
    { text: TEXTOS.ajustes.ahoraNo, role: 'cancel' },
    { text: TEXTOS.ajustes.continuar, handler: (): void => void this.permitirAlarmas() },
  ];

  protected readonly botonesConfirmar = computed(() => {
    const copia = this.pendiente()?.copia;
    return [
      { text: TEXTOS.ajustes.cancelar, role: 'cancel' },
      {
        text: TEXTOS.ajustes.reemplazar,
        role: 'destructive',
        handler: (): void => void this.reemplazar(copia!),
      },
    ];
  });

  constructor() {
    void this.cargarPrevia();
    void this.cargarAvisos();
  }

  protected async alternar(aviso: 'descanso' | 'entrenamiento', evento: Event): Promise<void> {
    const interruptor = evento.target as HTMLIonToggleElement;
    this.errorAvisos.set(false);
    this.rechazado.set(false);
    try {
      const resultado = await cambiarAviso(
        aviso,
        interruptor.checked,
        this.ajustes,
        this.notificaciones,
      );
      this.rechazado.set(resultado === 'sin-permiso');
      this.explicandoAlarmas.set(resultado === 'falta-exacta');
    } catch (error) {
      console.error('No se pudo cambiar el aviso', error);
      this.errorAvisos.set(true);
    }
    await this.cargarAvisos();
    // Si no se guardó, el interruptor vuelve a como estaba.
    interruptor.checked = this.avisos()?.[aviso] ?? false;
  }

  protected async cambiarHora(hora: string): Promise<void> {
    if (!horaValida(hora)) {
      return;
    }
    this.errorAvisos.set(false);
    try {
      await this.ajustes.guardarAvisos({ hora });
    } catch (error) {
      console.error('No se pudo guardar la hora del aviso', error);
      this.errorAvisos.set(true);
    }
    await this.cargarAvisos();
  }

  protected async permitirAlarmas(): Promise<void> {
    try {
      this.exactas.set(await this.notificaciones.pedirAlarmasExactas());
    } catch (error) {
      console.error('No se pudo abrir el permiso de alarmas', error);
      this.errorAvisos.set(true);
    }
  }

  protected async leerPermisos(): Promise<void> {
    try {
      const [permiso, exactas] = await Promise.all([
        this.notificaciones.permiso(),
        this.notificaciones.alarmasExactas(),
      ]);
      this.permiso.set(permiso);
      this.exactas.set(exactas);
    } catch (error) {
      console.error('No se pudieron leer los permisos', error);
    }
  }

  private async cargarAvisos(): Promise<void> {
    try {
      await this.leerPermisos();
      this.avisos.set(await this.ajustes.avisos());
    } catch (error) {
      console.error('No se pudieron cargar los avisos', error);
      this.errorAvisos.set(true);
    }
  }

  protected momento(fecha: Date): string {
    const hora = fecha.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
    return `${textoFecha(fechaLocal(fecha))}, ${hora}`;
  }

  protected async exportar(): Promise<void> {
    await this.ocuparse(this.textos.errorExportar, async () => {
      await this.archivos.compartir(`openfit-${fechaLocal()}.json`, await this.copias.exportar());
    });
  }

  protected async elegir(selector: HTMLInputElement): Promise<void> {
    const archivo = selector.files?.[0];
    // Se vacía para poder elegir otra vez el mismo archivo.
    selector.value = '';
    if (archivo) {
      await this.ocuparse(this.textos.errorLeer, async () => this.revisar(await archivo.text()));
    }
  }

  protected async restaurar(): Promise<void> {
    const { nombre } = this.previa()!;
    await this.ocuparse(this.textos.errorLeer, async () =>
      this.revisar(await this.archivos.leerCopiaPrevia(nombre)),
    );
  }

  /** Valida el texto y, si sirve, pide confirmación. */
  private async revisar(texto: string): Promise<void> {
    const lectura = await this.copias.leer(texto);
    if ('error' in lectura) {
      this.error.set(this.textos.errores[lectura.error]);
      return;
    }
    const { copia } = lectura;
    const planes = copia.tablas.plan.filter((p) => !p['archivado']).length;
    const sesiones = copia.tablas.sesion.filter((s) => (s['duracion_seg'] ?? null) !== null).length;
    const enCurso = await this.sesiones.enCurso();
    const detalle = [
      this.textos.detalle(this.momento(new Date(copia.fecha)), planes, sesiones),
      ...(enCurso ? [this.textos.sesionEnCurso] : []),
    ].join(' ');
    this.pendiente.set({ copia, detalle });
  }

  private async reemplazar(copia: Copia): Promise<void> {
    await this.ocuparse(this.textos.errorImportar, async () => {
      // Su serie puede dejar de existir, y su aviso ya no corresponde.
      this.temporizador.detener();
      await reemplazarConCopia(this.copias, this.archivos, copia);
      this.terminado.set(true);
    });
  }

  /** Las pantallas abiertas y el descanso en curso tienen datos viejos: se empieza de nuevo. */
  protected recargar(): void {
    window.location.replace('/tabs/hoy');
  }

  private async cargarPrevia(): Promise<void> {
    try {
      this.previa.set(await this.archivos.ultimaCopiaPrevia());
    } catch (error) {
      console.error('No se pudo buscar la copia previa', error);
    }
  }

  private async ocuparse(mensajeError: string, tarea: () => Promise<void>): Promise<void> {
    if (this.ocupado()) {
      return;
    }
    this.ocupado.set(true);
    this.error.set(null);
    try {
      await tarea();
    } catch (error) {
      console.error(mensajeError, error);
      this.error.set(mensajeError);
    } finally {
      this.ocupado.set(false);
      await this.cargarPrevia();
    }
  }
}
