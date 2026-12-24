import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { BaseDatos, Sentencia, ValorSql } from './base-datos';
import { MIGRACIONES } from './migraciones';

const NOMBRE = 'openfit';

@Injectable()
export class SqliteBaseDatos extends BaseDatos {
  private readonly sqlite = new SQLiteConnection(CapacitorSQLite);
  private readonly esWeb = Capacitor.getPlatform() === 'web';
  private conexion?: SQLiteDBConnection;
  private apertura?: Promise<void>;

  override abrir(): Promise<void> {
    this.apertura ??= this.conectar().catch((error: unknown) => {
      this.apertura = undefined;
      throw error;
    });
    return this.apertura;
  }

  override async consultar<T>(sql: string, valores: ValorSql[] = []): Promise<T[]> {
    const conexion = await this.obtenerConexion();
    const resultado = await conexion.query(sql, valores);
    return (resultado.values ?? []) as T[];
  }

  override async ejecutar(sql: string, valores: ValorSql[] = []): Promise<void> {
    const conexion = await this.obtenerConexion();
    await conexion.run(sql, valores);
    await this.persistirEnWeb();
  }

  override async ejecutarLote(sentencias: Sentencia[]): Promise<void> {
    const conexion = await this.obtenerConexion();
    await conexion.executeSet(
      sentencias.map(({ sql, valores = [] }) => ({ statement: sql, values: valores })),
      true,
    );
    await this.persistirEnWeb();
  }

  private async obtenerConexion(): Promise<SQLiteDBConnection> {
    await this.abrir();
    return this.conexion!;
  }

  private async conectar(): Promise<void> {
    if (this.esWeb) {
      await this.prepararWeb();
    }

    await this.sqlite.addUpgradeStatement(NOMBRE, MIGRACIONES);
    const version = MIGRACIONES[MIGRACIONES.length - 1].toVersion;

    const consistente = (await this.sqlite.checkConnectionsConsistency()).result;
    const existe = (await this.sqlite.isConnection(NOMBRE, false)).result;
    const conexion =
      consistente && existe
        ? await this.sqlite.retrieveConnection(NOMBRE, false)
        : await this.sqlite.createConnection(NOMBRE, false, 'no-encryption', version, false);

    await conexion.open();
    // Fuera de una transacción: dentro de una, SQLite ignora este ajuste.
    await conexion.execute('PRAGMA foreign_keys = ON;', false);
    this.conexion = conexion;
    await this.persistirEnWeb();
  }

  /** En el navegador, SQLite se emula con jeep-sqlite y se guarda en IndexedDB. */
  private async prepararWeb(): Promise<void> {
    const { defineCustomElements } = await import('jeep-sqlite/loader');
    defineCustomElements(window);

    if (!document.querySelector('jeep-sqlite')) {
      document.body.appendChild(document.createElement('jeep-sqlite'));
    }
    await customElements.whenDefined('jeep-sqlite');
    await this.sqlite.initWebStore();
  }

  private async persistirEnWeb(): Promise<void> {
    if (this.esWeb) {
      await this.sqlite.saveToStore(NOMBRE);
    }
  }
}
