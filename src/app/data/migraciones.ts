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
  {
    toVersion: 4,
    statements: [
      // `clave` es el nombre normalizado, para no repetir un equipo.
      `CREATE TABLE equipo (
        id TEXT PRIMARY KEY NOT NULL,
        nombre TEXT NOT NULL,
        clave TEXT NOT NULL UNIQUE
      );`,
      `CREATE TABLE registro_diario (
        fecha TEXT PRIMARY KEY NOT NULL,
        peso_kg REAL
      );`,
      `CREATE TABLE sesion (
        id TEXT PRIMARY KEY NOT NULL,
        fecha TEXT NOT NULL,
        inicio TEXT NOT NULL,
        duracion_seg INTEGER,
        plan_id TEXT REFERENCES plan (id),
        rutina_clave TEXT,
        rutina_nombre TEXT NOT NULL,
        semana INTEGER,
        descarga INTEGER NOT NULL DEFAULT 0,
        peso_corporal_kg REAL,
        rendimiento INTEGER,
        nota TEXT NOT NULL DEFAULT ''
      );`,
      // Solo puede haber una sesión en curso.
      'CREATE UNIQUE INDEX sesion_unica_en_curso ON sesion ((duracion_seg IS NULL)) WHERE duracion_seg IS NULL;',
      `CREATE TABLE sesion_ejercicio (
        id TEXT PRIMARY KEY NOT NULL,
        sesion_id TEXT NOT NULL REFERENCES sesion (id),
        orden INTEGER NOT NULL,
        ejercicio_id TEXT NOT NULL REFERENCES ejercicio (id),
        tipo_ejercicio TEXT NOT NULL,
        equipo_id TEXT REFERENCES equipo (id),
        sustituye_a TEXT REFERENCES ejercicio (id),
        omitido INTEGER NOT NULL DEFAULT 0,
        series INTEGER,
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
      `CREATE TABLE serie (
        id TEXT PRIMARY KEY NOT NULL,
        sesion_ejercicio_id TEXT NOT NULL REFERENCES sesion_ejercicio (id),
        orden INTEGER NOT NULL,
        tipo TEXT NOT NULL,
        kg REAL,
        peso_corporal_kg REAL,
        repeticiones INTEGER,
        por_lado INTEGER NOT NULL DEFAULT 0,
        duracion_seg INTEGER,
        distancia_m REAL,
        esfuerzo_escala TEXT,
        esfuerzo REAL,
        nota TEXT
      );`,
      'CREATE INDEX sesion_ejercicio_por_sesion ON sesion_ejercicio (sesion_id);',
      'CREATE INDEX serie_por_ejercicio ON serie (sesion_ejercicio_id);',
    ],
  },
  {
    toVersion: 5,
    // El descanso que siguió a la serie.
    statements: ['ALTER TABLE serie ADD COLUMN descanso_seg INTEGER;'],
  },
  {
    toVersion: 6,
    statements: [
      'ALTER TABLE registro_diario ADD COLUMN sueno_horas REAL;',
      'ALTER TABLE registro_diario ADD COLUMN sueno_calidad INTEGER;',
      'ALTER TABLE registro_diario ADD COLUMN energia INTEGER;',
      'ALTER TABLE registro_diario ADD COLUMN hambre INTEGER;',
      'ALTER TABLE registro_diario ADD COLUMN estres INTEGER;',
      'ALTER TABLE registro_diario ADD COLUMN molestias TEXT;',
    ],
  },
  {
    toVersion: 7,
    // Una sola fila: la app es de una persona.
    statements: [
      `CREATE TABLE perfil (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        fecha_nacimiento TEXT NOT NULL,
        nombre TEXT,
        apellido TEXT,
        altura_cm REAL,
        objetivo TEXT,
        nivel TEXT,
        experiencia TEXT,
        dias INTEGER,
        minutos INTEGER,
        equipamiento TEXT,
        actividades TEXT,
        lesiones TEXT,
        condiciones TEXT
      );`,
    ],
  },
];
