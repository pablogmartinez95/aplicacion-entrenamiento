import { Component, computed, input, linkedSignal } from '@angular/core';
import { marcasDeEje } from '../../core/progreso';

export interface PuntoGrafico {
  /** Posición en el tiempo, en días. */
  dia: number;
  valor: number;
  fecha: string;
  /** El valor con su unidad, para mostrarlo al tocar. */
  texto: string;
}

const ANCHO = 320;
const ALTO = 180;
const MARGEN = { izquierda: 40, derecha: 8, arriba: 8, abajo: 22 };

/**
 * Líneas y puntos sobre un eje de tiempo real. Cada tramo es una línea aparte; los puntos
 * sueltos, en gris, acompañan a la línea.
 */
@Component({
  selector: 'app-grafico-lineas',
  host: { class: 'block' },
  template: `
    <p class="min-h-6 text-center text-sm" aria-live="polite">
      @if (elegido(); as punto) {
        {{ punto.fecha }}: <strong>{{ punto.texto }}</strong>
      }
    </p>
    <svg
      class="w-full touch-manipulation"
      [attr.viewBox]="'0 0 ' + ancho + ' ' + alto"
      role="img"
      tabindex="0"
      [attr.aria-label]="descripcion()"
      (click)="tocar($event)"
      (keydown.arrowLeft)="mover($event, -1)"
      (keydown.arrowRight)="mover($event, 1)"
    >
      @for (marca of ejeY(); track marca.valor) {
        <line
          [attr.x1]="margen.izquierda"
          [attr.x2]="ancho - margen.derecha"
          [attr.y1]="marca.y"
          [attr.y2]="marca.y"
          stroke="currentColor"
          stroke-opacity="0.12"
        />
        <text
          [attr.x]="margen.izquierda - 6"
          [attr.y]="marca.y + 3"
          text-anchor="end"
          font-size="10"
          fill="currentColor"
          fill-opacity="0.7"
        >
          {{ marca.texto }}
        </text>
      }
      @for (texto of ejeX(); track $index) {
        <text
          [attr.x]="texto.x"
          [attr.y]="alto - 6"
          [attr.text-anchor]="texto.ancla"
          font-size="10"
          fill="currentColor"
          fill-opacity="0.7"
        >
          {{ texto.fecha }}
        </text>
      }
      @for (punto of sueltosUbicados(); track $index) {
        <circle
          [attr.cx]="punto.x"
          [attr.cy]="punto.y"
          r="2.5"
          fill="currentColor"
          fill-opacity="0.35"
        />
      }
      @for (tramo of tramosUbicados(); track $index) {
        <polyline
          [attr.points]="tramo.linea"
          fill="none"
          stroke="var(--ion-color-primary)"
          stroke-width="2"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
        <!-- Los extremos se marcan: un tramo de un solo punto no tiene línea. -->
        @for (punto of tramo.extremos; track $index) {
          <circle [attr.cx]="punto.x" [attr.cy]="punto.y" r="3" fill="var(--ion-color-primary)" />
        }
      }
      @if (marcador(); as punto) {
        <circle
          [attr.cx]="punto.x"
          [attr.cy]="punto.y"
          r="5"
          fill="var(--ion-color-primary)"
          stroke="var(--ion-background-color, #fff)"
          stroke-width="2"
        />
      }
    </svg>
    <table class="sr-only">
      <caption>
        {{
          descripcion()
        }}
      </caption>
      @for (punto of todos(); track $index) {
        <tr>
          <th>{{ punto.fecha }}</th>
          <td>{{ punto.texto }}</td>
        </tr>
      }
    </table>
  `,
})
export class GraficoLineas {
  readonly tramos = input.required<PuntoGrafico[][]>();
  readonly sueltos = input<PuntoGrafico[]>([]);
  readonly descripcion = input.required<string>();

  protected readonly ancho = ANCHO;
  protected readonly alto = ALTO;
  protected readonly margen = MARGEN;

  /** Ordenados en el tiempo, para recorrerlos con las flechas. */
  protected readonly todos = computed(() =>
    [...this.tramos().flat(), ...this.sueltos()].sort((a, b) => a.dia - b.dia),
  );
  /** Se olvida al cambiar los datos. */
  protected readonly elegido = linkedSignal<PuntoGrafico[], PuntoGrafico | null>({
    source: this.todos,
    computation: () => null,
  });

  private readonly marcas = computed(() => marcasDeEje(this.todos().map((p) => p.valor)));

  private x(dia: number): number {
    const todos = this.todos();
    const desde = todos[0].dia;
    const rango = todos.at(-1)!.dia - desde;
    const util = ANCHO - MARGEN.izquierda - MARGEN.derecha - 8;
    return MARGEN.izquierda + 4 + (rango === 0 ? util / 2 : ((dia - desde) / rango) * util);
  }

  private y(valor: number): number {
    const marcas = this.marcas();
    const desde = marcas[0];
    const proporcion = (valor - desde) / (marcas.at(-1)! - desde);
    return ALTO - MARGEN.abajo - proporcion * (ALTO - MARGEN.abajo - MARGEN.arriba);
  }

  private ubicar(punto: PuntoGrafico) {
    return { x: this.x(punto.dia), y: this.y(punto.valor) };
  }

  protected readonly ejeY = computed(() =>
    this.todos().length === 0
      ? []
      : this.marcas().map((valor) => ({
          valor,
          y: this.y(valor),
          texto: valor.toLocaleString('es'),
        })),
  );

  /** La primera y la última fecha; una sola si coinciden. */
  protected readonly ejeX = computed(() => {
    const todos = this.todos();
    if (todos.length === 0) {
      return [];
    }
    const primero = todos[0];
    const ultimo = todos.at(-1)!;
    return primero.fecha === ultimo.fecha
      ? [{ x: this.x(primero.dia), ancla: 'middle', fecha: primero.fecha }]
      : [
          { x: MARGEN.izquierda, ancla: 'start', fecha: primero.fecha },
          { x: ANCHO - MARGEN.derecha, ancla: 'end', fecha: ultimo.fecha },
        ];
  });

  protected readonly sueltosUbicados = computed(() => this.sueltos().map((p) => this.ubicar(p)));

  protected readonly tramosUbicados = computed(() =>
    this.tramos().map((tramo) => {
      const puntos = tramo.map((p) => this.ubicar(p));
      return {
        linea: puntos.map((p) => `${p.x},${p.y}`).join(' '),
        extremos: puntos.length === 1 ? puntos : [puntos[0], puntos.at(-1)!],
      };
    }),
  );

  protected readonly marcador = computed(() => {
    const punto = this.elegido();
    return punto ? this.ubicar(punto) : null;
  });

  /** El punto más cercano al toque: no hace falta acertarle. */
  protected tocar(evento: MouseEvent): void {
    const caja = (evento.currentTarget as SVGElement).getBoundingClientRect();
    const x = ((evento.clientX - caja.left) / caja.width) * ANCHO;
    const y = ((evento.clientY - caja.top) / caja.height) * ALTO;
    const distancia = (punto: PuntoGrafico) =>
      Math.hypot(this.x(punto.dia) - x, this.y(punto.valor) - y);
    const [cercano] = [...this.todos()].sort((a, b) => distancia(a) - distancia(b));
    this.elegido.set(cercano ?? null);
  }

  protected mover(evento: Event, paso: number): void {
    evento.preventDefault();
    const todos = this.todos();
    const actual = this.elegido();
    const posicion = actual ? todos.indexOf(actual) + paso : paso > 0 ? 0 : todos.length - 1;
    this.elegido.set(todos[Math.min(Math.max(posicion, 0), todos.length - 1)] ?? null);
  }
}
