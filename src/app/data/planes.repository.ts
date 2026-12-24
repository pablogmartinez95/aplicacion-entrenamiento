import { inject, Injectable, signal } from '@angular/core';
import { limpiarNombre } from '../core/ejercicio';
import { Dia, fechaLocal } from '../core/fecha';
import {
  ContenidoPlan,
  contenidoIgual,
  EjercicioPlanificado,
  EscalaEsfuerzo,
  Rango,
  Rutina,
} from '../core/plan';
import { Progresion } from '../core/sugerencia';
import { BaseDatos, Sentencia, ValorSql } from './base-datos';

export interface ResumenPlan {
  id: string;
  nombre: string;
  activo: boolean;
  /** `null` si nunca se activó. */
  fechaActivacion: string | null;
}

export interface Plan extends ResumenPlan {
  version: number;
  contenido: ContenidoPlan;
}

export interface ResumenVersion {
  numero: number;
  fecha: string;
}

export interface DatosPlan {
  id?: string;
  nombre: string;
  contenido: ContenidoPlan;
}

export abstract class PlanesRepository {
  /** Cambia con cada escritura, para que las pantallas abiertas vuelvan a leer. */
  readonly cambios = signal(0);

  /** Sin los eliminados; el activo primero. */
  abstract listar(): Promise<ResumenPlan[]>;
  /** Con el contenido de su última versión. */
  abstract obtener(id: string): Promise<Plan | null>;
  abstract obtenerActivo(): Promise<Plan | null>;
  /** De la más nueva a la más vieja. */
  abstract versiones(id: string): Promise<ResumenVersion[]>;
  abstract obtenerVersion(id: string, numero: number): Promise<ContenidoPlan | null>;
  /**
   * Crea o actualiza un plan y devuelve su id. Si ya se activó alguna vez y
   * cambió el contenido, agrega una versión; si no, reemplaza la actual.
   */
  abstract guardar(datos: DatosPlan): Promise<string>;
  /** Deja este plan como único activo; el ciclo empieza en `fecha`. */
  abstract activar(id: string, fecha: string): Promise<void>;
  /** Elimina el plan de las listas, sin borrarlo del historial. */
  abstract archivar(id: string): Promise<void>;
}

interface FilaPlan {
  id: string;
  nombre: string;
  activo: number;
  fecha_activacion: string | null;
}

interface FilaVersion {
  id: string;
  numero: number;
  fecha: string;
  progresion: Progresion['tipo'];
  incremento_kg: number | null;
  semanas: number | null;
  descarga_semana: number | null;
  descarga_reduccion: number | null;
  descarga_rir_min: number | null;
  descarga_rir_max: number | null;
}

interface FilaRutina {
  id: string;
  clave: string;
  nombre: string;
  dia: Dia;
}

interface FilaPlanificado {
  rutina_id: string;
  ejercicio_id: string;
  series: number;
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

const COLUMNAS_PLAN = 'id, nombre, activo, fecha_activacion';

@Injectable()
export class SqlitePlanesRepository extends PlanesRepository {
  private readonly baseDatos = inject(BaseDatos);

  override async listar(): Promise<ResumenPlan[]> {
    const filas = await this.baseDatos.consultar<FilaPlan>(
      `SELECT ${COLUMNAS_PLAN} FROM plan WHERE archivado = 0`,
    );
    return filas
      .map(aResumen)
      .sort(
        (a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre, 'es'),
      );
  }

  override obtener(id: string): Promise<Plan | null> {
    return this.buscar('id = ?', [id]);
  }

  override obtenerActivo(): Promise<Plan | null> {
    return this.buscar('activo = 1', []);
  }

  override versiones(id: string): Promise<ResumenVersion[]> {
    return this.baseDatos.consultar<ResumenVersion>(
      'SELECT numero, fecha FROM plan_version WHERE plan_id = ? ORDER BY numero DESC',
      [id],
    );
  }

  override async obtenerVersion(id: string, numero: number): Promise<ContenidoPlan | null> {
    const [fila] = await this.baseDatos.consultar<FilaVersion>(
      'SELECT * FROM plan_version WHERE plan_id = ? AND numero = ?',
      [id, numero],
    );
    return fila ? this.leerContenido(fila) : null;
  }

  override async guardar({ id, nombre, contenido }: DatosPlan): Promise<string> {
    const planId = id ?? crypto.randomUUID();
    const limpio = limpiarNombre(nombre);
    const anterior = id === undefined ? null : await this.obtener(id);

    if (anterior === null) {
      await this.escribir([
        { sql: 'INSERT INTO plan (id, nombre) VALUES (?, ?)', valores: [planId, limpio] },
        ...sentenciasVersion(crypto.randomUUID(), planId, 1, contenido),
      ]);
      return planId;
    }

    // El id va primero: el plugin de Android trata como lista un primer valor con forma de arreglo.
    const renombrar: Sentencia = {
      sql: 'UPDATE plan SET nombre = ?2 WHERE id = ?1',
      valores: [planId, limpio],
    };
    if (contenidoIgual(anterior.contenido, contenido)) {
      await this.escribir([renombrar]);
    } else if (anterior.fechaActivacion !== null) {
      await this.escribir([
        renombrar,
        ...sentenciasVersion(crypto.randomUUID(), planId, anterior.version + 1, contenido),
      ]);
    } else {
      const [actual] = await this.baseDatos.consultar<{ id: string }>(
        'SELECT id FROM plan_version WHERE plan_id = ? AND numero = ?',
        [planId, anterior.version],
      );
      await this.escribir([
        renombrar,
        ...sentenciasBorrarVersion(actual.id),
        ...sentenciasVersion(crypto.randomUUID(), planId, anterior.version, contenido),
      ]);
    }
    return planId;
  }

  override activar(id: string, fecha: string): Promise<void> {
    return this.escribir([
      { sql: 'UPDATE plan SET activo = 0 WHERE activo = 1' },
      {
        sql: 'UPDATE plan SET activo = 1, fecha_activacion = ?2 WHERE id = ?1 AND archivado = 0',
        valores: [id, fecha],
      },
    ]);
  }

  override archivar(id: string): Promise<void> {
    return this.escribir([
      { sql: 'UPDATE plan SET activo = 0, archivado = 1 WHERE id = ?', valores: [id] },
    ]);
  }

  private async escribir(sentencias: Sentencia[]): Promise<void> {
    await this.baseDatos.ejecutarLote(sentencias);
    this.cambios.update((n) => n + 1);
  }

  private async buscar(condicion: string, valores: ValorSql[]): Promise<Plan | null> {
    const [plan] = await this.baseDatos.consultar<FilaPlan>(
      `SELECT ${COLUMNAS_PLAN} FROM plan WHERE archivado = 0 AND ${condicion}`,
      valores,
    );
    if (!plan) {
      return null;
    }
    const [version] = await this.baseDatos.consultar<FilaVersion>(
      'SELECT * FROM plan_version WHERE plan_id = ? ORDER BY numero DESC LIMIT 1',
      [plan.id],
    );
    return {
      ...aResumen(plan),
      version: version.numero,
      contenido: await this.leerContenido(version),
    };
  }

  private async leerContenido(version: FilaVersion): Promise<ContenidoPlan> {
    const rutinas = await this.baseDatos.consultar<FilaRutina>(
      'SELECT id, clave, nombre, dia FROM rutina WHERE version_id = ? ORDER BY orden',
      [version.id],
    );
    const ejercicios = await this.baseDatos.consultar<FilaPlanificado>(
      `SELECT e.* FROM ejercicio_planificado e JOIN rutina r ON r.id = e.rutina_id
       WHERE r.version_id = ? ORDER BY e.orden`,
      [version.id],
    );
    return {
      progresion: aProgresion(version.progresion, version.incremento_kg),
      ciclo:
        version.semanas === null
          ? null
          : {
              semanas: version.semanas,
              descarga:
                version.descarga_semana === null
                  ? null
                  : {
                      semana: version.descarga_semana,
                      reduccionSeries: version.descarga_reduccion!,
                      rir: [version.descarga_rir_min!, version.descarga_rir_max!],
                    },
            },
      rutinas: rutinas.map(({ id, clave, nombre, dia }): Rutina => ({
        clave,
        nombre,
        dia,
        ejercicios: ejercicios.filter((e) => e.rutina_id === id).map(aPlanificado),
      })),
    };
  }
}

function aResumen({ id, nombre, activo, fecha_activacion }: FilaPlan): ResumenPlan {
  return { id, nombre, activo: activo === 1, fechaActivacion: fecha_activacion };
}

function aProgresion(tipo: Progresion['tipo'], incrementoKg: number | null): Progresion {
  return tipo === 'semanal' ? { tipo, incrementoKg: incrementoKg! } : { tipo };
}

function aRango(minimo: number | null, maximo: number | null): Rango | null {
  return minimo === null || maximo === null ? null : [minimo, maximo];
}

function aPlanificado(fila: FilaPlanificado): EjercicioPlanificado {
  const esfuerzo = aRango(fila.esfuerzo_min, fila.esfuerzo_max);
  return {
    ejercicioId: fila.ejercicio_id,
    series: fila.series,
    repeticiones: aRango(fila.repeticiones_min, fila.repeticiones_max),
    duracionSeg: aRango(fila.duracion_min, fila.duracion_max),
    porLado: fila.por_lado === 1,
    esfuerzo: esfuerzo && { escala: fila.esfuerzo_escala!, rango: esfuerzo },
    descansoSeg: aRango(fila.descanso_min, fila.descanso_max),
    progresion: fila.progresion === null ? null : aProgresion(fila.progresion, fila.incremento_kg),
  };
}

function incrementoDe(progresion: Progresion | null): number | null {
  return progresion?.tipo === 'semanal' ? progresion.incrementoKg : null;
}

function sentenciasBorrarVersion(versionId: string): Sentencia[] {
  return [
    {
      sql: `DELETE FROM ejercicio_planificado
            WHERE rutina_id IN (SELECT id FROM rutina WHERE version_id = ?)`,
      valores: [versionId],
    },
    { sql: 'DELETE FROM rutina WHERE version_id = ?', valores: [versionId] },
    { sql: 'DELETE FROM plan_version WHERE id = ?', valores: [versionId] },
  ];
}

function sentenciasVersion(
  versionId: string,
  planId: string,
  numero: number,
  { progresion, ciclo, rutinas }: ContenidoPlan,
): Sentencia[] {
  const sentencias: Sentencia[] = [
    insertar('plan_version', {
      id: versionId,
      plan_id: planId,
      numero,
      fecha: fechaLocal(),
      progresion: progresion.tipo,
      incremento_kg: incrementoDe(progresion),
      semanas: ciclo?.semanas ?? null,
      descarga_semana: ciclo?.descarga?.semana ?? null,
      descarga_reduccion: ciclo?.descarga?.reduccionSeries ?? null,
      descarga_rir_min: ciclo?.descarga?.rir[0] ?? null,
      descarga_rir_max: ciclo?.descarga?.rir[1] ?? null,
    }),
  ];

  rutinas.forEach((rutina, orden) => {
    const rutinaId = crypto.randomUUID();
    sentencias.push(
      insertar('rutina', {
        id: rutinaId,
        version_id: versionId,
        clave: rutina.clave,
        nombre: limpiarNombre(rutina.nombre),
        dia: rutina.dia,
        orden,
      }),
      ...rutina.ejercicios.map((e, posicion) =>
        insertar('ejercicio_planificado', {
          id: crypto.randomUUID(),
          rutina_id: rutinaId,
          ejercicio_id: e.ejercicioId,
          orden: posicion,
          series: e.series,
          repeticiones_min: e.repeticiones?.[0] ?? null,
          repeticiones_max: e.repeticiones?.[1] ?? null,
          duracion_min: e.duracionSeg?.[0] ?? null,
          duracion_max: e.duracionSeg?.[1] ?? null,
          por_lado: e.porLado ? 1 : 0,
          esfuerzo_escala: e.esfuerzo?.escala ?? null,
          esfuerzo_min: e.esfuerzo?.rango[0] ?? null,
          esfuerzo_max: e.esfuerzo?.rango[1] ?? null,
          descanso_min: e.descansoSeg?.[0] ?? null,
          descanso_max: e.descansoSeg?.[1] ?? null,
          progresion: e.progresion?.tipo ?? null,
          incremento_kg: incrementoDe(e.progresion),
        }),
      ),
    );
  });
  return sentencias;
}

/** La tabla y las columnas salen del código; solo los valores vienen del usuario. */
function insertar(tabla: string, fila: Record<string, ValorSql>): Sentencia {
  const columnas = Object.keys(fila);
  return {
    sql: `INSERT INTO ${tabla} (${columnas.join(', ')}) VALUES (${columnas.map(() => '?').join(', ')})`,
    valores: Object.values(fila),
  };
}
