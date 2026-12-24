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
  {
    toVersion: 3,
    statements: [
      `CREATE TABLE plan (
        id TEXT PRIMARY KEY NOT NULL,
        nombre TEXT NOT NULL,
        activo INTEGER NOT NULL DEFAULT 0,
        fecha_activacion TEXT,
        archivado INTEGER NOT NULL DEFAULT 0
      );`,
      'CREATE UNIQUE INDEX plan_unico_activo ON plan (activo) WHERE activo = 1;',
      `CREATE TABLE plan_version (
        id TEXT PRIMARY KEY NOT NULL,
        plan_id TEXT NOT NULL REFERENCES plan (id),
        numero INTEGER NOT NULL,
        fecha TEXT NOT NULL,
        progresion TEXT NOT NULL,
        incremento_kg REAL,
        semanas INTEGER,
        descarga_semana INTEGER,
        descarga_reduccion REAL,
        descarga_rir_min REAL,
        descarga_rir_max REAL,
        UNIQUE (plan_id, numero)
      );`,
      `CREATE TABLE rutina (
        id TEXT PRIMARY KEY NOT NULL,
        version_id TEXT NOT NULL REFERENCES plan_version (id),
        clave TEXT NOT NULL,
        nombre TEXT NOT NULL,
        dia TEXT NOT NULL,
        orden INTEGER NOT NULL
      );`,
      `CREATE TABLE ejercicio_planificado (
        id TEXT PRIMARY KEY NOT NULL,
        rutina_id TEXT NOT NULL REFERENCES rutina (id),
        ejercicio_id TEXT NOT NULL REFERENCES ejercicio (id),
        orden INTEGER NOT NULL,
        series INTEGER NOT NULL,
        repeticiones_min INTEGER,
        repeticiones_max INTEGER,
        duracion_min INTEGER,
        duracion_max INTEGER,
        por_lado INTEGER NOT NULL DEFAULT 0,
        esfuerzo_escala TEXT,
        esfuerzo_min REAL,
        esfuerzo_max REAL,
        descanso_min INTEGER,
        descanso_max INTEGER,
        progresion TEXT,
        incremento_kg REAL
      );`,
    ],
  },
];
