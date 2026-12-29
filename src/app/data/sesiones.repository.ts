import { inject, Injectable, signal } from '@angular/core';
import { sonComparables } from '../core/comparacion';
import { limpiarNombre, normalizarNombre } from '../core/ejercicio';
import { SesionAnterior } from '../core/historial';
import { EjercicioPlanificado, EscalaEsfuerzo } from '../core/plan';
import { Esfuerzo, TipoEjercicio, TipoSerie } from '../core/serie';
import { EjercicioSesion, SerieGuardada, SesionGuardada } from '../core/sesion';
import { Progresion } from '../core/sugerencia';
import { BaseDatos, Sentencia, ValorSql } from './base-datos';
import { aProgresion, aRango, incrementoDe, insertar } from './filas';

export interface Equipo {
  id: string;
  nombre: string;
}

export type CierreSesion = Pick<SesionGuardada, 'rendimiento' | 'nota'> & { duracionSeg: number };

/** Lo que se muestra de cada sesión en el historial. */
export interface SesionTerminada {
  id: string;
  fecha: string;
  rutinaNombre: string;
  duracionSeg: number;
  rendimiento: number | null;
  /** Sin calentamientos ni dropsets. */
  series: number;
}

export abstract class SesionesRepository {
  /** Cambia con cada escritura, para que las pantallas abiertas vuelvan a leer. */
  readonly cambios = signal(0);

  abstract obtener(id: string): Promise<SesionGuardada | null>;
  abstract enCurso(): Promise<SesionGuardada | null>;
  /** Sesiones terminadas con alguno de esos ejercicios, de la más reciente a la más antigua. */
  abstract anteriores(ejercicioIds: string[]): Promise<SesionAnterior[]>;
  /** De la más reciente a la más antigua. */
  abstract terminadas(): Promise<SesionTerminada[]>;
  /** Claves de las rutinas con una sesión terminada en esa fecha. */
  abstract rutinasHechas(fecha: string): Promise<string[]>;
  /** Falla si ya hay otra en curso. */
  abstract iniciar(sesion: SesionGuardada): Promise<void>;
  /** Agrega la serie, o la corrige si ya existe. */
  abstract guardarSerie(ejercicioSesionId: string, serie: SerieGuardada): Promise<void>;
  abstract eliminarSerie(id: string): Promise<void>;
  abstract anotarDescanso(serieId: string, segundos: number): Promise<void>;
  abstract agregarEjercicio(sesionId: string, ejercicio: EjercicioSesion): Promise<void>;
  /** Ejercicio, equipo, sustitución y omisión; solo si todavía no tiene series. */
  abstract actualizarEjercicio(ejercicio: EjercicioSesion): Promise<void>;
  /** El equipo se puede corregir también con series anotadas. */
  abstract elegirEquipo(ejercicioSesionId: string, equipoId: string | null): Promise<void>;
  /** Solo si no tiene series. */
  abstract quitarEjercicio(id: string): Promise<void>;
  abstract equipos(): Promise<Equipo[]>;
  /** Devuelve el id; si ya hay uno con ese nombre, el existente. */
  abstract crearEquipo(nombre: string): Promise<string>;
  abstract ultimoPesoCorporal(): Promise<number | null>;
  /** Lo guarda en la sesión y en el registro de ese día. */
  abstract anotarPesoCorporal(sesionId: string, fecha: string, kg: number): Promise<void>;
  abstract terminar(id: string, duracionSeg: number): Promise<void>;
  abstract guardarCierre(id: string, cierre: CierreSesion): Promise<void>;
  /** Borra la sesión con sus series. */
  abstract descartar(id: string): Promise<void>;
}

interface FilaSesion {
  id: string;
  fecha: string;
  inicio: string;
  duracion_seg: number | null;
  plan_id: string | null;
  rutina_clave: string | null;
  rutina_nombre: string;
  semana: number | null;
  descarga: number;
  peso_corporal_kg: number | null;
  rendimiento: number | null;
  nota: string;
}

interface FilaEjercicio {
  id: string;
  ejercicio_id: string;
  tipo_ejercicio: TipoEjercicio;
  equipo_id: string | null;
  sustituye_a: string | null;
  omitido: number;
  series: number | null;
  repeticiones_min: number | null;
  repeticiones_max: number | null;
  duracion_min: number | null;
  duracion_max: number | null;
  por_lado: number;
  esfuerzo_escala: EscalaEsfuerzo | null;
  esfuerzo_min: number | null;
  esfuerzo_max: number | null;
  descanso_min: number | null;
  descanso_max: number | null;
  progresion: Progresion['tipo'] | null;
  incremento_kg: number | null;
}

/** `mas-de-2` es un RIR sin número. */
type EscalaGuardada = EscalaEsfuerzo | 'mas-de-2';

interface FilaSerie {
  id: string;
  sesion_ejercicio_id: string;
  tipo: TipoSerie;
  kg: number | null;
  peso_corporal_kg: number | null;
  repeticiones: number | null;
  por_lado: number;
  duracion_seg: number | null;
  distancia_m: number | null;
  esfuerzo_escala: EscalaGuardada | null;
  esfuerzo: number | null;
  nota: string | null;
  descanso_seg: number | null;
}

type FilaAnterior = FilaSerie &
  Pick<FilaEjercicio, 'ejercicio_id' | 'tipo_ejercicio' | 'equipo_id'> &
  Pick<FilaSesion, 'fecha' | 'inicio' | 'rutina_clave' | 'rutina_nombre'> & { sesion_id: string };

/** El ejercicio todavía no tiene series. */
const SIN_SERIES =
  'NOT EXISTS (SELECT 1 FROM serie WHERE sesion_ejercicio_id = sesion_ejercicio.id)';

@Injectable()
export class SqliteSesionesRepository extends SesionesRepository {
  private readonly baseDatos = inject(BaseDatos);

  override obtener(id: string): Promise<SesionGuardada | null> {
    return this.buscar('id = ?', [id]);
  }

  override enCurso(): Promise<SesionGuardada | null> {
    return this.buscar('duracion_seg IS NULL', []);
  }

  override async anteriores(ejercicioIds: string[]): Promise<SesionAnterior[]> {
    if (ejercicioIds.length === 0) {
      return [];
    }
    const filas = await this.baseDatos.consultar<FilaAnterior>(
      `SELECT s.*, e.ejercicio_id, e.tipo_ejercicio, e.equipo_id,
              x.id AS sesion_id, x.fecha, x.inicio, x.rutina_clave, x.rutina_nombre
       FROM serie s
       JOIN sesion_ejercicio e ON e.id = s.sesion_ejercicio_id
       JOIN sesion x ON x.id = e.sesion_id
       WHERE x.duracion_seg IS NOT NULL
         AND e.ejercicio_id IN (${ejercicioIds.map(() => '?').join(', ')})
       ORDER BY x.inicio DESC, e.orden, s.orden`,
      ejercicioIds,
    );
    const sesiones = new Map<string, SesionAnterior>();
    for (const fila of filas) {
      let sesion = sesiones.get(fila.sesion_id);
      if (!sesion) {
        sesion = {
          id: fila.sesion_id,
          fecha: fila.fecha,
          inicio: fila.inicio,
          rutinaId: fila.rutina_clave,
          rutinaNombre: fila.rutina_nombre,
          ejercicios: [],
        };
        sesiones.set(fila.sesion_id, sesion);
      }
      // Un ejercicio repetido en la sesión se junta: son series del mismo contexto.
      const contexto = {
        ejercicioId: fila.ejercicio_id,
        tipoEjercicio: fila.tipo_ejercicio,
        equipoId: fila.equipo_id,
      };
      let ejercicio = sesion.ejercicios.find((e) => sonComparables(e, contexto));
      if (!ejercicio) {
        ejercicio = { ...contexto, series: [] };
        sesion.ejercicios.push(ejercicio);
      }
      ejercicio.series.push(aSerie(fila));
    }
    return [...sesiones.values()];
  }

  override terminadas(): Promise<SesionTerminada[]> {
    return this.baseDatos.consultar<SesionTerminada>(
      `SELECT x.id, x.fecha, x.rutina_nombre AS rutinaNombre, x.duracion_seg AS duracionSeg,
              x.rendimiento,
              (SELECT COUNT(*) FROM serie s JOIN sesion_ejercicio e ON e.id = s.sesion_ejercicio_id
               WHERE e.sesion_id = x.id AND s.tipo IN ('normal', 'superserie')) AS series
       FROM sesion x
       WHERE x.duracion_seg IS NOT NULL
       ORDER BY x.inicio DESC`,
    );
  }

  override async rutinasHechas(fecha: string): Promise<string[]> {
    const filas = await this.baseDatos.consultar<{ rutina_clave: string }>(
      `SELECT rutina_clave FROM sesion
       WHERE fecha = ? AND duracion_seg IS NOT NULL AND rutina_clave IS NOT NULL`,
      [fecha],
    );
    return filas.map((f) => f.rutina_clave);
  }

  override iniciar(sesion: SesionGuardada): Promise<void> {
    const { pesoCorporalKg } = sesion;
    return this.escribir([
      insertar('sesion', {
        id: sesion.id,
        fecha: sesion.fecha,
        inicio: sesion.inicio,
        plan_id: sesion.planId,
        rutina_clave: sesion.rutinaId,
        rutina_nombre: sesion.rutinaNombre,
        semana: sesion.semana,
        descarga: sesion.descarga ? 1 : 0,
        peso_corporal_kg: pesoCorporalKg,
      }),
      ...sesion.ejercicios.map((e, orden) => sentenciaEjercicio(sesion.id, e, orden)),
      ...(pesoCorporalKg === null ? [] : [sentenciaPeso(sesion.fecha, pesoCorporalKg)]),
    ]);
  }

  override guardarSerie(ejercicioSesionId: string, serie: SerieGuardada): Promise<void> {
    const [escala, esfuerzo] = deEsfuerzo(serie.esfuerzo);
    // El id va primero: el plugin de Android trata como lista un primer valor con forma de arreglo.
    return this.escribir([
      {
        sql: `INSERT INTO serie (id, sesion_ejercicio_id, orden, tipo, kg, peso_corporal_kg,
                repeticiones, por_lado, duracion_seg, distancia_m, esfuerzo_escala, esfuerzo, nota)
              VALUES (?, ?,
                (SELECT COALESCE(MAX(orden), -1) + 1 FROM serie WHERE sesion_ejercicio_id = ?),
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                tipo = excluded.tipo, kg = excluded.kg,
                peso_corporal_kg = excluded.peso_corporal_kg,
                repeticiones = excluded.repeticiones, por_lado = excluded.por_lado,
                duracion_seg = excluded.duracion_seg, distancia_m = excluded.distancia_m,
                esfuerzo_escala = excluded.esfuerzo_escala, esfuerzo = excluded.esfuerzo,
                nota = excluded.nota`,
        valores: [
          serie.id,
          ejercicioSesionId,
          ejercicioSesionId,
          serie.tipo,
          serie.kg,
          serie.pesoCorporalKg,
          serie.repeticiones,
          serie.porLado ? 1 : 0,
          serie.duracionSeg,
          serie.distanciaM ?? null,
          escala,
          esfuerzo,
          serie.nota?.trim() || null,
        ],
      },
    ]);
  }

  override eliminarSerie(id: string): Promise<void> {
    return this.escribir([{ sql: 'DELETE FROM serie WHERE id = ?', valores: [id] }]);
  }

  override anotarDescanso(serieId: string, segundos: number): Promise<void> {
    return this.escribir([
      { sql: 'UPDATE serie SET descanso_seg = ?2 WHERE id = ?1', valores: [serieId, segundos] },
    ]);
  }

  override agregarEjercicio(sesionId: string, ejercicio: EjercicioSesion): Promise<void> {
    // El orden sigue al último de la sesión.
    return this.escribir([
      sentenciaEjercicio(sesionId, ejercicio, 0),
      {
        sql: `UPDATE sesion_ejercicio SET orden =
                (SELECT COALESCE(MAX(orden), -1) + 1 FROM sesion_ejercicio AS otro
                 WHERE otro.sesion_id = sesion_ejercicio.sesion_id AND otro.id <> sesion_ejercicio.id)
              WHERE id = ?`,
        valores: [ejercicio.id],
      },
    ]);
  }

  override actualizarEjercicio(e: EjercicioSesion): Promise<void> {
    return this.escribir([
      {
        sql: `UPDATE sesion_ejercicio SET ejercicio_id = ?2, tipo_ejercicio = ?3, equipo_id = ?4,
                sustituye_a = ?5, omitido = ?6
              WHERE id = ?1 AND ${SIN_SERIES}`,
        valores: [
          e.id,
          e.ejercicioId,
          e.tipoEjercicio,
          e.equipoId,
          e.sustituyeA,
          e.omitido ? 1 : 0,
        ],
      },
    ]);
  }

  override elegirEquipo(ejercicioSesionId: string, equipoId: string | null): Promise<void> {
    return this.escribir([
      {
        sql: 'UPDATE sesion_ejercicio SET equipo_id = ?2 WHERE id = ?1',
        valores: [ejercicioSesionId, equipoId],
      },
    ]);
  }

  override quitarEjercicio(id: string): Promise<void> {
    return this.escribir([
      { sql: `DELETE FROM sesion_ejercicio WHERE id = ?1 AND ${SIN_SERIES}`, valores: [id] },
    ]);
  }

  override async equipos(): Promise<Equipo[]> {
    const equipos = await this.baseDatos.consultar<Equipo>('SELECT id, nombre FROM equipo');
    return equipos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));
  }

  override async crearEquipo(nombre: string): Promise<string> {
    const clave = normalizarNombre(nombre);
    await this.baseDatos.ejecutar(
      `INSERT INTO equipo (id, nombre, clave) VALUES (?, ?, ?)
       ON CONFLICT(clave) DO NOTHING`,
      [crypto.randomUUID(), limpiarNombre(nombre), clave],
    );
    const [equipo] = await this.baseDatos.consultar<{ id: string }>(
      'SELECT id FROM equipo WHERE clave = ?',
      [clave],
    );
    return equipo.id;
  }

  override async ultimoPesoCorporal(): Promise<number | null> {
    const [fila] = await this.baseDatos.consultar<{ peso_kg: number }>(
      'SELECT peso_kg FROM registro_diario WHERE peso_kg IS NOT NULL ORDER BY fecha DESC LIMIT 1',
    );
    return fila?.peso_kg ?? null;
  }

  override anotarPesoCorporal(sesionId: string, fecha: string, kg: number): Promise<void> {
    return this.escribir([
      { sql: 'UPDATE sesion SET peso_corporal_kg = ?2 WHERE id = ?1', valores: [sesionId, kg] },
      sentenciaPeso(fecha, kg),
    ]);
  }

  override terminar(id: string, duracionSeg: number): Promise<void> {
    return this.escribir([
      {
        sql: 'UPDATE sesion SET duracion_seg = ?2 WHERE id = ?1 AND duracion_seg IS NULL',
        valores: [id, duracionSeg],
      },
    ]);
  }

  override guardarCierre(id: string, cierre: CierreSesion): Promise<void> {
    return this.escribir([
      {
        sql: `UPDATE sesion SET duracion_seg = ?2, rendimiento = ?3, nota = ?4
              WHERE id = ?1 AND duracion_seg IS NOT NULL`,
        valores: [id, cierre.duracionSeg, cierre.rendimiento, cierre.nota.trim()],
      },
    ]);
  }

  override descartar(id: string): Promise<void> {
    return this.escribir([
      {
        sql: `DELETE FROM serie WHERE sesion_ejercicio_id IN
                (SELECT id FROM sesion_ejercicio WHERE sesion_id = ?)`,
        valores: [id],
      },
      { sql: 'DELETE FROM sesion_ejercicio WHERE sesion_id = ?', valores: [id] },
      { sql: 'DELETE FROM sesion WHERE id = ?', valores: [id] },
    ]);
  }

  private async escribir(sentencias: Sentencia[]): Promise<void> {
    await this.baseDatos.ejecutarLote(sentencias);
    this.cambios.update((n) => n + 1);
  }

  private async buscar(condicion: string, valores: ValorSql[]): Promise<SesionGuardada | null> {
    const [sesion] = await this.baseDatos.consultar<FilaSesion>(
      `SELECT * FROM sesion WHERE ${condicion}`,
      valores,
    );
    if (!sesion) {
      return null;
    }
    const ejercicios = await this.baseDatos.consultar<FilaEjercicio>(
      'SELECT * FROM sesion_ejercicio WHERE sesion_id = ? ORDER BY orden',
      [sesion.id],
    );
    const series = await this.baseDatos.consultar<FilaSerie>(
      `SELECT s.* FROM serie s JOIN sesion_ejercicio e ON e.id = s.sesion_ejercicio_id
       WHERE e.sesion_id = ? ORDER BY s.orden`,
      [sesion.id],
    );
    return {
      id: sesion.id,
      fecha: sesion.fecha,
      inicio: sesion.inicio,
      duracionSeg: sesion.duracion_seg,
      planId: sesion.plan_id,
      rutinaId: sesion.rutina_clave,
      rutinaNombre: sesion.rutina_nombre,
      semana: sesion.semana,
      descarga: sesion.descarga === 1,
      pesoCorporalKg: sesion.peso_corporal_kg,
      rendimiento: sesion.rendimiento,
      nota: sesion.nota,
      ejercicios: ejercicios.map((fila) => ({
        ...aEjercicio(fila),
        series: series.filter((s) => s.sesion_ejercicio_id === fila.id).map(aSerie),
      })),
    };
  }
}

function sentenciaPeso(fecha: string, kg: number): Sentencia {
  return {
    sql: `INSERT INTO registro_diario (fecha, peso_kg) VALUES (?, ?)
          ON CONFLICT(fecha) DO UPDATE SET peso_kg = excluded.peso_kg`,
    valores: [fecha, kg],
  };
}

function sentenciaEjercicio(sesionId: string, e: EjercicioSesion, orden: number): Sentencia {
  const p = e.previsto;
  return insertar('sesion_ejercicio', {
    id: e.id,
    sesion_id: sesionId,
    orden,
    ejercicio_id: e.ejercicioId,
    tipo_ejercicio: e.tipoEjercicio,
    equipo_id: e.equipoId,
    sustituye_a: e.sustituyeA,
    omitido: e.omitido ? 1 : 0,
    series: p?.series ?? null,
    repeticiones_min: p?.repeticiones?.[0] ?? null,
    repeticiones_max: p?.repeticiones?.[1] ?? null,
    duracion_min: p?.duracionSeg?.[0] ?? null,
    duracion_max: p?.duracionSeg?.[1] ?? null,
    por_lado: p?.porLado ? 1 : 0,
    esfuerzo_escala: p?.esfuerzo?.escala ?? null,
    esfuerzo_min: p?.esfuerzo?.rango[0] ?? null,
    esfuerzo_max: p?.esfuerzo?.rango[1] ?? null,
    descanso_min: p?.descansoSeg?.[0] ?? null,
    descanso_max: p?.descansoSeg?.[1] ?? null,
    progresion: p?.progresion?.tipo ?? null,
    incremento_kg: incrementoDe(p?.progresion ?? null),
  });
}

function aPrevisto(fila: FilaEjercicio): EjercicioPlanificado | null {
  if (fila.series === null) {
    return null;
  }
  const esfuerzo = aRango(fila.esfuerzo_min, fila.esfuerzo_max);
  return {
    ejercicioId: fila.sustituye_a ?? fila.ejercicio_id,
    series: fila.series,
    repeticiones: aRango(fila.repeticiones_min, fila.repeticiones_max),
    duracionSeg: aRango(fila.duracion_min, fila.duracion_max),
    porLado: fila.por_lado === 1,
    esfuerzo: esfuerzo && { escala: fila.esfuerzo_escala!, rango: esfuerzo },
    descansoSeg: aRango(fila.descanso_min, fila.descanso_max),
    progresion: fila.progresion === null ? null : aProgresion(fila.progresion, fila.incremento_kg),
  };
}

function aEjercicio(fila: FilaEjercicio): Omit<EjercicioSesion, 'series'> {
  return {
    id: fila.id,
    ejercicioId: fila.ejercicio_id,
    tipoEjercicio: fila.tipo_ejercicio,
    equipoId: fila.equipo_id,
    sustituyeA: fila.sustituye_a,
    omitido: fila.omitido === 1,
    previsto: aPrevisto(fila),
  };
}

function deEsfuerzo(esfuerzo: Esfuerzo | null): [EscalaGuardada | null, number | null] {
  if (esfuerzo === null) {
    return [null, null];
  }
  if ('rpe' in esfuerzo) {
    return ['rpe', esfuerzo.rpe];
  }
  return esfuerzo.rir === 'mas-de-2' ? ['mas-de-2', null] : ['rir', esfuerzo.rir];
}

function aEsfuerzo(escala: EscalaGuardada | null, valor: number | null): Esfuerzo | null {
  if (escala === null) {
    return null;
  }
  if (escala === 'mas-de-2') {
    return { rir: 'mas-de-2' };
  }
  return escala === 'rpe' ? { rpe: valor! } : { rir: valor! };
}

function aSerie(fila: FilaSerie): SerieGuardada {
  return {
    id: fila.id,
    tipo: fila.tipo,
    kg: fila.kg,
    pesoCorporalKg: fila.peso_corporal_kg,
    repeticiones: fila.repeticiones,
    porLado: fila.por_lado === 1,
    duracionSeg: fila.duracion_seg,
    distanciaM: fila.distancia_m,
    esfuerzo: aEsfuerzo(fila.esfuerzo_escala, fila.esfuerzo),
    ...(fila.nota === null ? {} : { nota: fila.nota }),
    ...(fila.descanso_seg == null ? {} : { descansoSeg: fila.descanso_seg }),
  };
}
