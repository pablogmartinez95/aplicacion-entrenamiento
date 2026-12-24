import { inject, Injectable } from '@angular/core';
import { esPesoBarraValido, PESO_BARRA_POR_DEFECTO } from '../core/peso-barra';
import { BaseDatos } from './base-datos';

const CLAVE_PESO_BARRA = 'peso_barra_kg';

export abstract class AjustesRepository {
  abstract pesoBarra(): Promise<number>;
  abstract guardarPesoBarra(kg: number): Promise<void>;
}

@Injectable()
export class SqliteAjustesRepository extends AjustesRepository {
  private readonly baseDatos = inject(BaseDatos);

  override async pesoBarra(): Promise<number> {
    const filas = await this.baseDatos.consultar<{ valor: string }>(
      'SELECT valor FROM ajuste WHERE clave = ?;',
      [CLAVE_PESO_BARRA],
    );
    const kg = Number(filas[0]?.valor);
    return esPesoBarraValido(kg) ? kg : PESO_BARRA_POR_DEFECTO;
  }

  override async guardarPesoBarra(kg: number): Promise<void> {
    if (!esPesoBarraValido(kg)) {
      throw new RangeError(`Peso de barra no válido: ${kg}`);
    }
    await this.baseDatos.ejecutar('INSERT OR REPLACE INTO ajuste (clave, valor) VALUES (?, ?);', [
      CLAVE_PESO_BARRA,
      String(kg),
    ]);
  }
}
