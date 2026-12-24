import type { capSQLiteVersionUpgrade } from '@capacitor-community/sqlite';

/**
 * Cambios del esquema, en orden. Una migración ya usada no se edita:
 * se agrega otra con el número siguiente.
 */
export const MIGRACIONES: capSQLiteVersionUpgrade[] = [
  {
    toVersion: 1,
    statements: ['CREATE TABLE ajuste (clave TEXT PRIMARY KEY NOT NULL, valor TEXT NOT NULL);'],
  },
  {
    toVersion: 2,
    statements: [
      `CREATE TABLE ejercicio (
        id TEXT PRIMARY KEY NOT NULL,
        nombre TEXT NOT NULL,
        tipo TEXT NOT NULL,
        grupo TEXT NOT NULL,
        propio INTEGER NOT NULL DEFAULT 0,
        archivado INTEGER NOT NULL DEFAULT 0
      );`,
    ],
  },
];
