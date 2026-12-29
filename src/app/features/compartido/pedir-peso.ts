import { Component, computed, input, output } from '@angular/core';
import { IonAlert } from '@ionic/angular/ion-alert';
import { leerKg } from '../../core/carga';
import { TEXTOS } from '../../textos';

/** Pregunta el peso corporal; se puede omitir. */
@Component({
  selector: 'app-pedir-peso',
  imports: [IonAlert],
  template: `
    <ion-alert
      [isOpen]="abierto()"
      [header]="textos.titulo"
      [message]="textos.detalle"
      [inputs]="campos()"
      [buttons]="botones()"
      (didDismiss)="responder($event)"
    />
  `,
})
export class PedirPeso {
  readonly abierto = input.required<boolean>();
  readonly sugerido = input<number | null>(null);
  readonly textoAceptar = input.required<string>();
  /** `null` si se omitió. */
  readonly respondido = output<number | null>();
  readonly cancelado = output<void>();

  protected readonly textos = TEXTOS.pesoCorporal;
  protected readonly campos = computed(() => [
    {
      name: 'peso',
      type: 'text' as const,
      value: this.sugerido()?.toLocaleString('es') ?? '',
      placeholder: TEXTOS.pesoCorporal.campo,
      attributes: { inputmode: 'decimal' as const, 'aria-label': TEXTOS.pesoCorporal.campo },
    },
  ]);
  protected readonly botones = computed(() => [
    { text: TEXTOS.pesoCorporal.cancelar, role: 'cancel' },
    { text: TEXTOS.pesoCorporal.omitir, role: 'omitir' },
    {
      text: this.textoAceptar(),
      role: 'aceptar',
      // Con un peso que no se entiende, la pregunta sigue abierta.
      handler: ({ peso }: { peso: string }) => !!leerKg(peso),
    },
  ]);

  protected responder({ detail }: CustomEvent): void {
    if (!this.abierto()) {
      return;
    }
    if (detail.role === 'aceptar') {
      this.respondido.emit(leerKg(detail.data.values.peso));
    } else if (detail.role === 'omitir') {
      this.respondido.emit(null);
    } else {
      this.cancelado.emit();
    }
  }
}
