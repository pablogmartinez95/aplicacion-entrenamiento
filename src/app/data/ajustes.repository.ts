import { inject, Injectable, signal } from '@angular/core';
import { AjustesAvisos, HORA_POR_DEFECTO, horaValida } from '../core/avisos';
import { BaseDatos } from './base-datos';

const CLAVES = {
  descanso: 'aviso_descanso',
  entrenamiento: 'aviso_entrenamiento',
  hora: 'aviso_hora',
} as const;

export abstract class AjustesRepository {
  /** Cambia con cada escritura, para que las pantallas abiertas vuelvan a leer. */
  readonly cambios = signal(0);

  abstract avisos(): Promise<AjustesAvisos>;
  abstract guardarAvisos(cambios: Partial<AjustesAvisos>): Promise<void>;
}

@Injectable()
export class SqliteAjustesRepository extends AjustesRepository {
  private readonly baseDatos = inject(BaseDatos);

  override async avisos(): Promise<AjustesAvisos> {
    const filas = await this.baseDatos.consultar<{ clave: string; valor: string }>(
      'SELECT clave, valor FROM ajuste WHERE clave IN (?, ?, ?)',
      Object.values(CLAVES),
    );
    const valores = new Map(filas.map((f) => [f.clave, f.valor]));
    const hora = valores.get(CLAVES.hora) ?? '';
    return {
      descanso: valores.get(CLAVES.descanso) === '1',
      entrenamiento: valores.get(CLAVES.entrenamiento) === '1',
      hora: horaValida(hora) ? hora : HORA_POR_DEFECTO,
    };
  }

  override async guardarAvisos(cambios: Partial<AjustesAvisos>): Promise<void> {
    await this.baseDatos.ejecutarLote(
      Object.entries(cambios).map(([nombre, valor]) => ({
        sql: `INSERT INTO ajuste (clave, valor) VALUES (?, ?)
              ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor`,
        valores: [
          CLAVES[nombre as keyof AjustesAvisos],
          typeof valor === 'boolean' ? (valor ? '1' : '0') : valor,
        ],
      })),
    );
    this.cambios.update((n) => n + 1);
  }
}
