import { Component } from '@angular/core';
import { TEXTOS } from '../../textos';
import { PantallaVacia } from '../compartido/pantalla-vacia';

@Component({
  selector: 'app-progreso',
  imports: [PantallaVacia],
  template: `<app-pantalla-vacia
    [titulo]="textos.progreso.titulo"
    [mensaje]="textos.progreso.vacio"
  />`,
})
export class Progreso {
  protected readonly textos = TEXTOS;
}
