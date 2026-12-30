import { TestBed } from '@angular/core/testing';
import { BaseDatos } from './base-datos';
import { crearBaseDatos } from './base-de-prueba';
import { Copia, ESQUEMA, TABLAS } from './copia-datos';
import { CopiasRepository, SqliteCopiasRepository } from './copias.repository';
import { EjerciciosRepository } from './ejercicios.repository';

async function crear() {
  const base = await crearBaseDatos();
  const sincronizarCatalogo = vi.fn(async () => undefined);
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: BaseDatos, useValue: base.baseDatos },
      { provide: EjerciciosRepository, useValue: { sincronizarCatalogo } },
      { provide: CopiasRepository, useClass: SqliteCopiasRepository },
    ],
  });
  return { ...base, repositorio: TestBed.inject(CopiasRepository), sincronizarCatalogo };
}

/** Al menos una fila en cada tabla, para recorrer todas las claves foráneas. */
function cargarDatos(ejecutar: (sql: string) => void): void {
  [
    `INSERT INTO ajuste VALUES ('version_catalogo', '1')`,
    `INSERT INTO perfil (id, fecha_nacimiento, nombre) VALUES (1, '1990-05-10', 'Ana')`,
    `INSERT INTO ejercicio (id, nombre, tipo, grupo) VALUES ('press', 'Press', 'barra', 'pecho')`,
    `INSERT INTO equipo VALUES ('q', 'Banco 2', 'banco 2')`,
    `INSERT INTO plan VALUES ('p', 'Plan', 1, '2026-12-01', 0)`,
    `INSERT INTO plan_version (id, plan_id, numero, fecha, progresion) VALUES ('v', 'p', 1, '2026-12-01', 'ninguna')`,
    `INSERT INTO rutina VALUES ('r', 'v', 'k', 'Torso', 'lunes', 0)`,
    `INSERT INTO ejercicio_planificado (id, rutina_id, ejercicio_id, orden, series) VALUES ('ep', 'r', 'press', 0, 3)`,
    `INSERT INTO registro_diario (fecha, peso_kg, molestias) VALUES ('2026-12-02', 80.5, 'Hombro')`,
    `INSERT INTO sesion (id, fecha, inicio, duracion_seg, plan_id, rutina_nombre) VALUES ('s', '2026-12-02', '2026-12-02T10:00:00Z', 3600, 'p', 'Torso')`,
    `INSERT INTO sesion_ejercicio (id, sesion_id, orden, ejercicio_id, tipo_ejercicio, equipo_id) VALUES ('se', 's', 0, 'press', 'barra', 'q')`,
    `INSERT INTO serie (id, sesion_ejercicio_id, orden, tipo, kg, repeticiones) VALUES ('x', 'se', 0, 'normal', 82.5, 8)`,
  ].forEach(ejecutar);
}

async function copiaDe(repositorio: CopiasRepository, texto: string): Promise<Copia> {
  const lectura = await repositorio.leer(texto);
  if ('error' in lectura) {
    throw new Error(lectura.error);
  }
  return lectura.copia;
}

async function exportarConDatos() {
  const origen = await crear();
  cargarDatos(origen.ejecutar);
  return origen.repositorio.exportar();
}

describe('SqliteCopiasRepository', () => {
  it('incluye en las copias todas las tablas del esquema', async () => {
    const { consultar } = await crear();
    const tablas = consultar<{ name: string }>(
      `SELECT name FROM sqlite_master WHERE type = 'table'`,
    );

    expect(TABLAS.map((t) => t.nombre).sort()).toEqual(tablas.map((t) => t.name).sort());
  });

  it('reemplaza los datos por los exportados', async () => {
    const texto = await exportarConDatos();
    const destino = await crear();
    destino.ejecutar(`INSERT INTO registro_diario (fecha, peso_kg) VALUES ('2020-01-01', 1)`);

    await destino.repositorio.reemplazar(await copiaDe(destino.repositorio, texto));

    const despues = JSON.parse(await destino.repositorio.exportar()) as Copia;
    expect(despues.tablas).toEqual((JSON.parse(texto) as Copia).tablas);
    expect(destino.sincronizarCatalogo).toHaveBeenCalledOnce();
  });

  it('no cambia nada si una referencia está rota', async () => {
    const copia = JSON.parse(await exportarConDatos()) as Copia;
    copia.tablas.serie[0]['sesion_ejercicio_id'] = 'no-existe';
    const destino = await crear();
    cargarDatos(destino.ejecutar);
    const antes = (JSON.parse(await destino.repositorio.exportar()) as Copia).tablas;

    await expect(
      destino.repositorio.reemplazar(await copiaDe(destino.repositorio, JSON.stringify(copia))),
    ).rejects.toThrow();

    expect((JSON.parse(await destino.repositorio.exportar()) as Copia).tablas).toEqual(antes);
  });

  it('acepta una copia de un esquema anterior, con los valores por defecto', async () => {
    const copia = JSON.parse(await exportarConDatos()) as Copia;
    copia.esquema = 4;
    delete copia.tablas.serie[0]['descanso_seg'];
    delete copia.tablas.sesion[0]['nota'];
    const destino = await crear();

    await destino.repositorio.reemplazar(await copiaDe(destino.repositorio, JSON.stringify(copia)));

    expect(destino.consultar('SELECT descanso_seg FROM serie')).toEqual([{ descanso_seg: null }]);
    expect(destino.consultar('SELECT nota FROM sesion')).toEqual([{ nota: '' }]);
  });

  it('acepta una copia sin perfil, de antes de que existiera', async () => {
    const copia = JSON.parse(await exportarConDatos()) as { esquema: number; tablas: object };
    copia.esquema = 6;
    delete (copia.tablas as Record<string, unknown>)['perfil'];
    const destino = await crear();
    cargarDatos(destino.ejecutar);

    await destino.repositorio.reemplazar(await copiaDe(destino.repositorio, JSON.stringify(copia)));

    expect(destino.consultar('SELECT * FROM perfil')).toEqual([]);
  });

  it('rechaza lo que no puede importar entero', async () => {
    const texto = await exportarConDatos();
    const { repositorio } = await crear();
    const cambiada = async (cambiar: (copia: any) => void) => {
      const copia = JSON.parse(texto);
      cambiar(copia);
      return repositorio.leer(JSON.stringify(copia));
    };

    expect(await repositorio.leer(texto.slice(0, 50))).toEqual({ error: 'json' });
    expect(await repositorio.leer('[]')).toEqual({ error: 'formato' });
    expect(await cambiada((c) => (c.formato = 'otro'))).toEqual({ error: 'formato' });
    expect(await cambiada((c) => (c.esquema = ESQUEMA + 1))).toEqual({ error: 'version' });
    expect(await cambiada((c) => (c.version = 2))).toEqual({ error: 'version' });
    for (const cambiar of [
      (c: any) => (c.tablas.otra = []),
      (c: any) => delete c.tablas.serie,
      (c: any) => (c.tablas.serie[0]['columna; DROP TABLE serie'] = 1),
      (c: any) => delete c.tablas.serie[0].kg,
      (c: any) => (c.tablas.serie[0].kg = '82,5'),
      (c: any) => (c.tablas.plan[0].nombre = null),
      (c: any) => (c.fecha = 'ayer'),
    ]) {
      expect(await cambiada(cambiar)).toEqual({ error: 'danado' });
    }
  });
});
