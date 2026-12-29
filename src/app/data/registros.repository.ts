import { inject, Injectable, signal } from '@angular/core';
import { Peso } from '../core/progreso';
import { estaVacio, RegistroDiario } from '../core/registro';
import { BaseDatos } from './base-datos';

export abstract class RegistrosRepository {
  /** Cambia con cada escritura, para que las pantallas abiertas vuelvan a leer. */
  readonly cambios = signal(0);

  abstract obtener(fecha: string): Promise<RegistroDiario | null>;
  /** Los días con peso anotado, del más antiguo al más reciente. */
  abstract pesos(): Promise<Peso[]>;
  /** Reemplaza el del día; si está vacío, lo borra. */
  abstract guardar(registro: RegistroDiario): Promise<void>;
}

interface FilaRegistro {
  fecha: string;
  peso_kg: number | null;
  sueno_horas: number | null;
  sueno_calidad: number | null;
  energia: number | null;
  hambre: number | null;
  estres: number | null;
  molestias: string | null;
}

@Injectable()
export class SqliteRegistrosRepository extends RegistrosRepository {
  private readonly baseDatos = inject(BaseDatos);

  override async obtener(fecha: string): Promise<RegistroDiario | null> {
    const [fila] = await this.baseDatos.consultar<FilaRegistro>(
      'SELECT * FROM registro_diario WHERE fecha = ?',
      [fecha],
    );
    return fila
      ? {
          fecha: fila.fecha,
          pesoKg: fila.peso_kg,
          suenoHoras: fila.sueno_horas,
          suenoCalidad: fila.sueno_calidad,
          energia: fila.energia,
          hambre: fila.hambre,
          estres: fila.estres,
          molestias: fila.molestias ?? '',
        }
      : null;
  }

  override pesos(): Promise<Peso[]> {
    return this.baseDatos.consultar<Peso>(
      'SELECT fecha, peso_kg AS kg FROM registro_diario WHERE peso_kg IS NOT NULL ORDER BY fecha',
    );
  }

  override async guardar(registro: RegistroDiario): Promise<void> {
    if (estaVacio(registro)) {
      await this.baseDatos.ejecutar('DELETE FROM registro_diario WHERE fecha = ?', [
        registro.fecha,
      ]);
    } else {
      await this.baseDatos.ejecutar(
        `INSERT INTO registro_diario
           (fecha, peso_kg, sueno_horas, sueno_calidad, energia, hambre, estres, molestias)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(fecha) DO UPDATE SET
           peso_kg = excluded.peso_kg, sueno_horas = excluded.sueno_horas,
           sueno_calidad = excluded.sueno_calidad, energia = excluded.energia,
           hambre = excluded.hambre, estres = excluded.estres, molestias = excluded.molestias`,
        [
          registro.fecha,
          registro.pesoKg,
          registro.suenoHoras,
          registro.suenoCalidad,
          registro.energia,
          registro.hambre,
          registro.estres,
          registro.molestias.trim() || null,
        ],
      );
    }
    this.cambios.update((n) => n + 1);
  }
}
