import { Component, input } from '@angular/core';
import { Ejercicio } from '../../core/ejercicio';
import { ContenidoPlan } from '../../core/plan';
import { TEXTOS } from '../../textos';
import { resumenCiclo, textoProgresion } from './formato';
import { VistaRutina } from './vista-rutina';

/** El contenido de una versión en solo lectura. */
@Component({
  selector: 'app-vista-plan',
  imports: [VistaRutina],
  template: `
    <div class="px-4 py-2 text-sm opacity-70">
      <p>{{ textos.progresion }}: {{ progresion(contenido().progresion) }}</p>
      <p>{{ ciclo(contenido()) }}</p>
    </div>
    @for (rutina of contenido().rutinas; track rutina.clave) {
      <app-vista-rutina [rutina]="rutina" [ejercicios]="ejercicios()" />
    }
  `,
})
export class VistaPlan {
  readonly contenido = input.required<ContenidoPlan>();
  readonly ejercicios = input.required<ReadonlyMap<string, Ejercicio>>();
  protected readonly textos = TEXTOS.plan;
  protected readonly progresion = textoProgresion;
  protected readonly ciclo = resumenCiclo;
}
