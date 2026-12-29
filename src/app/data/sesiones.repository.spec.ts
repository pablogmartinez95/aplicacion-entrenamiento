import { TestBed } from '@angular/core/testing';
import { rutina, serie } from '../core/datos-de-prueba';
import { prepararSesion } from '../core/sesion';
import { BaseDatos, Sentencia, ValorSql } from './base-datos';
import { SesionesRepository, SqliteSesionesRepository } from './sesiones.repository';

function crear() {
  const baseDatos = {
    consultar: vi.fn(async (_sql: string, _valores?: ValorSql[]): Promise<object[]> => []),
    ejecutarLote: vi.fn(async (_sentencias: Sentencia[]) => undefined),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: BaseDatos, useValue: baseDatos },
      { provide: SesionesRepository, useClass: SqliteSesionesRepository },
    ],
  });
  const repositorio = TestBed.inject(SesionesRepository);
  const lote = () => baseDatos.ejecutarLote.mock.calls[0][0];
  const tablas = () => lote().map((s) => s.sql.trim().split(/\s+/).slice(0, 3).join(' '));
  return { repositorio, baseDatos, lote, tablas };
}

function sesion(pesoCorporalKg: number | null = null) {
  return prepararSesion({
    planId: 'p',
    progresion: { tipo: 'semanal', incrementoKg: 2.5 },
    rutina: rutina(),
    semana: null,
    descarga: false,
    fecha: '2026-01-05',
    inicio: '2026-01-05T18:00:00.000Z',
    pesoCorporalKg,
    tipoDe: () => 'barra',
  });
}

/** Cada `?` necesita su valor. */
function parametrosCompletos(sentencias: Sentencia[]): boolean {
  return sentencias.every(({ sql, valores = [] }) => {
    const numerados = sql.match(/\?\d+/g);
    const esperados = numerados ? new Set(numerados).size : (sql.match(/\?/g)?.length ?? 0);
    return esperados === valores.length;
  });
}

describe('SqliteSesionesRepository', () => {
  it('guarda la sesión con sus ejercicios y el peso del día', async () => {
    const { repositorio, lote, tablas } = crear();

    await repositorio.iniciar(sesion(80));

    expect(tablas()).toEqual([
      'INSERT INTO sesion',
      'INSERT INTO sesion_ejercicio',
      'INSERT INTO registro_diario',
    ]);
    expect(parametrosCompletos(lote())).toBe(true);
    expect(repositorio.cambios()).toBe(1);
  });

  it('da un valor a cada parámetro al anotar una serie', async () => {
    const { repositorio, lote } = crear();

    await repositorio.guardarSerie('e', { ...serie({ esfuerzo: { rir: 'mas-de-2' } }), id: 's' });

    expect(parametrosCompletos(lote())).toBe(true);
    expect(lote()[0].valores).toContain('mas-de-2');
  });

  it('anota el descanso de una serie', async () => {
    const { repositorio, lote } = crear();

    await repositorio.anotarDescanso('s', 90);

    expect(parametrosCompletos(lote())).toBe(true);
    expect(lote()[0].valores).toEqual(['s', 90]);
  });

  it('borra las series y los ejercicios antes que la sesión', async () => {
    const { repositorio, tablas } = crear();

    await repositorio.descartar('s');

    expect(tablas()).toEqual([
      'DELETE FROM serie',
      'DELETE FROM sesion_ejercicio',
      'DELETE FROM sesion',
    ]);
  });

  it('agrupa las series anteriores por sesión y ejercicio', async () => {
    const { repositorio, baseDatos } = crear();
    const fila = (sesion_id: string, fecha: string, kg: number) => ({
      sesion_id,
      fecha,
      inicio: `${fecha}T18:00:00.000Z`,
      rutina_clave: 'a',
      rutina_nombre: 'Torso',
      ejercicio_id: 'press-banca-barra',
      tipo_ejercicio: 'barra',
      equipo_id: null,
      tipo: 'normal',
      kg,
      esfuerzo_escala: null,
      nota: null,
    });
    baseDatos.consultar.mockResolvedValueOnce([
      fila('2', '2026-01-12', 60),
      fila('2', '2026-01-12', 62.5),
      fila('1', '2026-01-05', 55),
    ]);

    const anteriores = await repositorio.anteriores(['press-banca-barra']);

    expect(anteriores.map((s) => s.ejercicios.map((e) => e.series.map((x) => x.kg)))).toEqual([
      [[60, 62.5]],
      [[55]],
    ]);
    expect(anteriores[0]).toMatchObject({
      id: '2',
      inicio: '2026-01-12T18:00:00.000Z',
      rutinaNombre: 'Torso',
    });
  });

  it('no consulta el historial sin ejercicios', async () => {
    const { repositorio, baseDatos } = crear();

    expect(await repositorio.anteriores([])).toEqual([]);
    expect(baseDatos.consultar).not.toHaveBeenCalled();
  });

  it('reconstruye la sesión desde las filas', async () => {
    const { repositorio, baseDatos } = crear();
    const original = sesion();
    await repositorio.iniciar(original);
    await repositorio.guardarSerie(original.ejercicios[0].id, {
      ...serie({ esfuerzo: { rpe: 8.5 }, distanciaM: null }),
      id: 's',
    });
    // Las filas se arman con las columnas y los valores que se insertaron.
    const [[inicio], [anotada]] = baseDatos.ejecutarLote.mock.calls.map((c) => c[0]);
    const fila = ({ sql, valores }: Sentencia) => {
      const columnas = sql.match(/\(([^)]+)\)/)![1].split(',');
      return Object.fromEntries(columnas.map((c, i) => [c.trim(), valores![i]]));
    };
    const ejercicio = fila(baseDatos.ejecutarLote.mock.calls[0][0][1]);
    const valores = anotada.valores!;
    baseDatos.consultar
      .mockResolvedValueOnce([{ duracion_seg: null, rendimiento: null, nota: '', ...fila(inicio) }])
      .mockResolvedValueOnce([ejercicio])
      .mockResolvedValueOnce([
        {
          id: valores[0],
          sesion_ejercicio_id: valores[1],
          tipo: valores[3],
          kg: valores[4],
          peso_corporal_kg: valores[5],
          repeticiones: valores[6],
          por_lado: valores[7],
          duracion_seg: valores[8],
          distancia_m: valores[9],
          esfuerzo_escala: valores[10],
          esfuerzo: valores[11],
          nota: valores[12],
        },
      ]);

    const leida = await repositorio.enCurso();

    expect(leida!.ejercicios[0].previsto).toEqual(original.ejercicios[0].previsto);
    expect(leida!.ejercicios[0].series).toEqual([
      { ...serie({ esfuerzo: { rpe: 8.5 }, distanciaM: null }), id: 's' },
    ]);
  });
});

describe('SqliteSesionesRepository.terminadas', () => {
  it('pide solo las terminadas, de la más reciente a la más antigua', async () => {
    const { repositorio, baseDatos } = crear();

    await repositorio.terminadas();

    const [sql] = baseDatos.consultar.mock.calls[0];
    expect(sql).toContain('duracion_seg IS NOT NULL');
    expect(sql).toContain('ORDER BY x.inicio DESC');
  });
});
