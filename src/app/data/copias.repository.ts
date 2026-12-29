import { inject, Injectable } from '@angular/core';
import { BaseDatos } from './base-datos';
import {
  Columna,
  Copia,
  ESQUEMA,
  Fila,
  FORMATO,
  Lectura,
  leerCopia,
  Tabla,
  TABLAS,
  VERSION_FORMATO,
} from './copia-datos';
import { EjerciciosRepository } from './ejercicios.repository';
import { insertar } from './filas';

/** Todos los datos de la app, para guardarlos en un archivo y recuperarlos. */
export abstract class CopiasRepository {
  /** El contenido del archivo. */
  abstract exportar(): Promise<string>;
  /** Valida un archivo sin tocar los datos. */
  abstract leer(texto: string): Promise<Lectura>;
  /** Cambia todos los datos por los de la copia; si falla, quedan como estaban. */
  abstract reemplazar(copia: Copia): Promise<void>;
}

@Injectable()
export class SqliteCopiasRepository extends CopiasRepository {
  private readonly baseDatos = inject(BaseDatos);
  private readonly ejercicios = inject(EjerciciosRepository);

  override async exportar(): Promise<string> {
    const tablas = {} as Record<Tabla, Fila[]>;
    for (const { nombre } of TABLAS) {
      tablas[nombre] = await this.baseDatos.consultar<Fila>(`SELECT * FROM ${nombre}`);
    }
    const copia: Copia = {
      formato: FORMATO,
      version: VERSION_FORMATO,
      esquema: ESQUEMA,
      fecha: new Date().toISOString(),
      tablas,
    };
    return JSON.stringify(copia);
  }

  override async leer(texto: string): Promise<Lectura> {
    const columnas = {} as Record<Tabla, Columna[]>;
    for (const { nombre } of TABLAS) {
      columnas[nombre] = await this.columnas(nombre);
    }
    return leerCopia(texto, columnas);
  }

  override async reemplazar({ tablas }: Copia): Promise<void> {
    // Se borra al revés y se inserta en orden, para respetar las claves foráneas.
    await this.baseDatos.ejecutarLote([
      ...[...TABLAS].reverse().map(({ nombre }) => ({ sql: `DELETE FROM ${nombre}` })),
      ...TABLAS.flatMap(({ nombre }) => tablas[nombre].map((fila) => insertar(nombre, fila))),
    ]);
    try {
      // La copia puede traer el catálogo de otra versión de la app.
      await this.ejercicios.sincronizarCatalogo();
    } catch (error) {
      // Los datos ya se reemplazaron; el arranque lo vuelve a intentar.
      console.error('No se pudo actualizar el catálogo', error);
    }
  }

  private async columnas(tabla: Tabla): Promise<Columna[]> {
    const filas = await this.baseDatos.consultar<{
      name: string;
      type: string;
      obligatoria: number;
      dflt_value: string | null;
    }>(`SELECT name, type, "notnull" AS obligatoria, dflt_value FROM pragma_table_info(?)`, [
      tabla,
    ]);
    return filas.map((f) => ({
      nombre: f.name,
      tipo: f.type,
      obligatoria: f.obligatoria === 1,
      conDefecto: f.dflt_value !== null,
    }));
  }
}
