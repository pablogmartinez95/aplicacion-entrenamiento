// @ts-expect-error: sql.js no trae tipos. La variante asm no necesita cargar un .wasm.
import initSqlJs from 'sql.js/dist/sql-asm.js';
import { BaseDatos, Sentencia, ValorSql } from './base-datos';
import { MIGRACIONES } from './migraciones';

/** SQLite de verdad en memoria, con el esquema de la app y las claves foráneas activas. */
export async function crearBaseDatos() {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON');
  for (const { statements } of MIGRACIONES) {
    statements.forEach((sql) => db.run(sql));
  }

  const consultar = <T>(sql: string, valores: ValorSql[] = []): T[] => {
    const sentencia = db.prepare(sql, valores);
    const filas: T[] = [];
    while (sentencia.step()) {
      filas.push(sentencia.getAsObject());
    }
    sentencia.free();
    return filas;
  };
  const baseDatos: BaseDatos = {
    abrir: async () => undefined,
    consultar: async <T>(sql: string, valores?: ValorSql[]) => consultar<T>(sql, valores),
    ejecutar: async (sql, valores) => void db.run(sql, valores),
    ejecutarLote: async (sentencias: Sentencia[]) => {
      db.run('BEGIN');
      try {
        sentencias.forEach(({ sql, valores }) => db.run(sql, valores));
        db.run('COMMIT');
      } catch (error) {
        db.run('ROLLBACK');
        throw error;
      }
    },
  };
  return { baseDatos, consultar, ejecutar: (sql: string) => void db.run(sql) };
}
