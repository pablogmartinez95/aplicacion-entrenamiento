import { Component, computed, inject, signal } from '@angular/core';
import { IonAlert } from '@ionic/angular/ion-alert';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { fechaLocal } from '../../core/fecha';
import { Copia } from '../../data/copia-datos';
import { CopiasRepository } from '../../data/copias.repository';
import { SesionesRepository } from '../../data/sesiones.repository';
import { Archivos, CopiaPrevia } from '../../platform/archivos';
import { TEXTOS } from '../../textos';
import { textoFecha } from '../compartido/fechas';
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
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
  host: { class: 'flex h-full flex-col' },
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
  protected readonly textos = TEXTOS.ajustes;

  protected readonly ocupado = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly previa = signal<CopiaPrevia | null>(null);
  protected readonly pendiente = signal<Pendiente | null>(null);
  protected readonly terminado = signal(false);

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
