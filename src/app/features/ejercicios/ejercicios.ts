import { Component } from '@angular/core';
import { TEXTOS } from '../../textos';
import { PantallaVacia } from '../compartido/pantalla-vacia';

@Component({
  selector: 'app-ejercicios',
  imports: [PantallaVacia],
  template: `<app-pantalla-vacia
    [titulo]="textos.ejercicios.titulo"
    [mensaje]="textos.ejercicios.vacio"
  />`,
})
export class Ejercicios {
  protected readonly textos = TEXTOS;
}
