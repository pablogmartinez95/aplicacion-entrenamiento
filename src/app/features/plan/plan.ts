import { Component } from '@angular/core';
import { TEXTOS } from '../../textos';
import { PantallaVacia } from '../compartido/pantalla-vacia';

@Component({
  selector: 'app-plan',
  imports: [PantallaVacia],
  template: `<app-pantalla-vacia [titulo]="textos.plan.titulo" [mensaje]="textos.plan.vacio" />`,
})
export class Plan {
  protected readonly textos = TEXTOS;
}
