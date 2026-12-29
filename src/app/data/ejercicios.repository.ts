import { inject, Injectable, signal } from '@angular/core';
import { Ejercicio, limpiarNombre } from '../core/ejercicio';
import { BaseDatos, Sentencia, ValorSql } from './base-datos';
import { CATALOGO, VERSION_CATALOGO } from './catalogo';

const CLAVE_VERSION = 'version_catalogo';

export type DatosEjercicio = Pick<Ejercicio, 'nombre' | 'tipo' | 'grupo'> & { id?: string };

export abstract class EjerciciosRepository {
  /** Cambia al guardar o eliminar, para que las pantallas abiertas vuelvan a leer. */
  readonly cambios = signal(0);

  /** Catálogo y propios, sin los eliminados. */
  abstract listar(): Promise<Ejercicio[]>;
  /** Incluye los eliminados, que un plan puede seguir usando. */
  abstract listarTodos(): Promise<Ejercicio[]>;
  /** Crea un ejercicio propio, o actualiza el que tenga ese `id`. Devuelve su id. */
  abstract guardar(datos: DatosEjercicio): Promise<string>;
  /** Elimina un ejercicio propio de las listas, sin borrarlo del historial. */
  abstract archivar(id: string): Promise<void>;
  abstract sincronizarCatalogo(): Promise<void>;
}

@Injectable()
export class SqliteEjerciciosRepository extends EjerciciosRepository {
  private readonly baseDatos = inject(BaseDatos);

  override listar(): Promise<Ejercicio[]> {
    return this.leer('WHERE archivado = 0');
  }

  override listarTodos(): Promise<Ejercicio[]> {
    return this.leer('');
  }

  private async leer(filtro: string): Promise<Ejercicio[]> {
    const filas = await this.baseDatos.consultar<Omit<Ejercicio, 'propio'> & { propio: number }>(
      `SELECT id, nombre, tipo, grupo, propio FROM ejercicio ${filtro}`,
    );
    return filas.map((fila) => ({ ...fila, propio: fila.propio === 1 }));
  }

  override async guardar({ id, nombre, tipo, grupo }: DatosEjercicio): Promise<string> {
    const ejercicioId = id ?? crypto.randomUUID();
    await this.escribir(
      `INSERT INTO ejercicio (id, nombre, tipo, grupo, propio) VALUES (?, ?, ?, ?, 1)
       ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre, tipo = excluded.tipo, grupo = excluded.grupo
       WHERE propio = 1`,
      [ejercicioId, limpiarNombre(nombre), tipo, grupo],
    );
    return ejercicioId;
  }

  override archivar(id: string): Promise<void> {
    return this.escribir('UPDATE ejercicio SET archivado = 1 WHERE id = ? AND propio = 1', [id]);
  }

  private async escribir(sql: string, valores: ValorSql[]): Promise<void> {
    await this.baseDatos.ejecutar(sql, valores);
    this.cambios.update((n) => n + 1);
  }

  override async sincronizarCatalogo(): Promise<void> {
    const [guardada] = await this.baseDatos.consultar<{ valor: string }>(
      'SELECT valor FROM ajuste WHERE clave = ?',
      [CLAVE_VERSION],
    );
    if (guardada?.valor === String(VERSION_CATALOGO)) {
      return;
    }

    // Se archiva todo el catálogo y cada ejercicio vigente se reactiva: así salen los retirados.
    const ejercicios: Sentencia[] = CATALOGO.map(({ id, nombre, tipo, grupo }) => ({
      sql: `INSERT INTO ejercicio (id, nombre, tipo, grupo) VALUES (?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              nombre = excluded.nombre, tipo = excluded.tipo, grupo = excluded.grupo, archivado = 0`,
      valores: [id, nombre, tipo, grupo],
    }));

    await this.baseDatos.ejecutarLote([
      { sql: 'UPDATE ejercicio SET archivado = 1 WHERE propio = 0' },
      ...ejercicios,
      {
        sql: `INSERT INTO ajuste (clave, valor) VALUES (?, ?)
              ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor`,
        valores: [CLAVE_VERSION, String(VERSION_CATALOGO)],
      },
    ]);
  }
}
