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
];
