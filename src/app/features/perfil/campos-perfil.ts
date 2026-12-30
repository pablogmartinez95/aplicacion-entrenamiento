import { Component, input, output } from '@angular/core';
import { IonInput } from '@ionic/angular/ion-input';
import { IonItem } from '@ionic/angular/ion-item';
import { IonList } from '@ionic/angular/ion-list';
import { IonSelect } from '@ionic/angular/ion-select';
import { IonSelectOption } from '@ionic/angular/ion-select-option';
import { IonTextarea } from '@ionic/angular/ion-textarea';
import { fechaLocal } from '../../core/fecha';
import { NIVELES_FISICOS } from '../../core/perfil';
import { TEXTOS } from '../../textos';
import { Campos, CampoTexto } from './campos';

interface Campo {
  clave: CampoTexto;
  tipo: 'text' | 'date' | 'area';
  teclado?: 'numeric' | 'decimal';
}

const POR_PASO: Campo[][] = [
  [
    { clave: 'nombre', tipo: 'text' },
    { clave: 'apellido', tipo: 'text' },
    { clave: 'fechaNacimiento', tipo: 'date' },
  ],
  [
    { clave: 'altura', tipo: 'text', teclado: 'decimal' },
    { clave: 'peso', tipo: 'text', teclado: 'decimal' },
    { clave: 'objetivo', tipo: 'area' },
  ],
  [
    { clave: 'experiencia', tipo: 'area' },
    { clave: 'dias', tipo: 'text', teclado: 'numeric' },
    { clave: 'minutos', tipo: 'text', teclado: 'numeric' },
    { clave: 'equipamiento', tipo: 'area' },
    { clave: 'actividades', tipo: 'area' },
  ],
  [
    { clave: 'lesiones', tipo: 'area' },
    { clave: 'condiciones', tipo: 'area' },
  ],
];

/** Los campos de un paso del perfil. */
@Component({
  selector: 'app-campos-perfil',
  imports: [IonInput, IonItem, IonList, IonSelect, IonSelectOption, IonTextarea],
  template: `
    <h2 class="px-4 pt-4 text-lg font-bold">{{ textos.pasos[paso()] }}</h2>
    @if (paso() === 3) {
      <p class="px-4 pt-2 text-sm opacity-70">{{ textos.avisoSalud }}</p>
    }
    <ion-list>
      @if (paso() === 2) {
        <ion-item>
          <ion-select
            interface="action-sheet"
            [cancelText]="textos.cancelar"
            [label]="textos.nivel"
            [value]="campos().nivel"
            (ionChange)="cambiado.emit({ nivel: $event.detail.value })"
          >
            <ion-select-option [value]="null">{{ textos.sinIndicar }}</ion-select-option>
            @for (nivel of niveles; track nivel) {
              <ion-select-option [value]="nivel">{{ textos.niveles[nivel] }}</ion-select-option>
            }
          </ion-select>
        </ion-item>
      }
      @for (campo of deEstePaso(); track campo.clave) {
        <ion-item>
          @if (campo.tipo === 'area') {
            <ion-textarea
              labelPlacement="stacked"
              autocapitalize="sentences"
              [label]="textos.campos[campo.clave]"
              [autoGrow]="true"
              [maxlength]="500"
              [value]="campos()[campo.clave]"
              (ionInput)="escribir(campo.clave, $event.detail.value)"
            />
          } @else {
            <ion-input
              labelPlacement="stacked"
              autocapitalize="words"
              [type]="campo.tipo"
              [inputmode]="campo.teclado"
              [max]="campo.tipo === 'date' ? hoy : undefined"
              [maxlength]="60"
              [label]="textos.campos[campo.clave]"
              [value]="campos()[campo.clave]"
              (ionInput)="escribir(campo.clave, $event.detail.value)"
            />
          }
        </ion-item>
      }
    </ion-list>
  `,
})
export class CamposPerfil {
  protected readonly textos = TEXTOS.perfil;
  protected readonly niveles = NIVELES_FISICOS;
  protected readonly hoy = fechaLocal();

  readonly paso = input.required<number>();
  readonly campos = input.required<Campos>();
  /** El peso solo se pide en el alta; después se anota en el registro diario. */
  readonly conPeso = input(false);
  readonly cambiado = output<Partial<Campos>>();

  protected deEstePaso(): Campo[] {
    return POR_PASO[this.paso()].filter((c) => this.conPeso() || c.clave !== 'peso');
  }

  protected escribir(clave: CampoTexto, valor: string | number | null | undefined): void {
    this.cambiado.emit({ [clave]: String(valor ?? '') });
  }
}
