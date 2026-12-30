import { inject, Injectable, signal } from '@angular/core';
import { NivelFisico, Perfil } from '../core/perfil';
import { Peso } from '../core/progreso';
import { BaseDatos } from './base-datos';
import { sentenciaPeso } from './filas';

export abstract class PerfilRepository {
  /** Cambia con cada escritura, para que las pantallas abiertas vuelvan a leer. */
  readonly cambios = signal(0);

  abstract obtener(): Promise<Perfil | null>;
  /** Junto con el perfil puede anotar el peso de un día, o se guarda todo o nada. */
  abstract guardar(perfil: Perfil, peso?: Peso): Promise<void>;
}

interface FilaPerfil {
  fecha_nacimiento: string;
  nombre: string | null;
  apellido: string | null;
  altura_cm: number | null;
  objetivo: string | null;
  nivel: NivelFisico | null;
  experiencia: string | null;
  dias: number | null;
  minutos: number | null;
  equipamiento: string | null;
  actividades: string | null;
  lesiones: string | null;
  condiciones: string | null;
}

@Injectable()
export class SqlitePerfilRepository extends PerfilRepository {
  private readonly baseDatos = inject(BaseDatos);

  override async obtener(): Promise<Perfil | null> {
    const [fila] = await this.baseDatos.consultar<FilaPerfil>('SELECT * FROM perfil');
    return fila
      ? {
          nombre: fila.nombre ?? '',
          apellido: fila.apellido ?? '',
          fechaNacimiento: fila.fecha_nacimiento,
          alturaCm: fila.altura_cm,
          objetivo: fila.objetivo ?? '',
          nivel: fila.nivel,
          experiencia: fila.experiencia ?? '',
          dias: fila.dias,
          minutos: fila.minutos,
          equipamiento: fila.equipamiento ?? '',
          actividades: fila.actividades ?? '',
          lesiones: fila.lesiones ?? '',
          condiciones: fila.condiciones ?? '',
        }
      : null;
  }

  override async guardar(perfil: Perfil, peso?: Peso): Promise<void> {
    const texto = (valor: string) => valor.trim() || null;
    // La fecha va primero: el plugin de Android trata como lista un primer valor con forma de arreglo.
    const fila = {
      fecha_nacimiento: perfil.fechaNacimiento,
      nombre: texto(perfil.nombre),
      apellido: texto(perfil.apellido),
      altura_cm: perfil.alturaCm,
      objetivo: texto(perfil.objetivo),
      nivel: perfil.nivel,
      experiencia: texto(perfil.experiencia),
      dias: perfil.dias,
      minutos: perfil.minutos,
      equipamiento: texto(perfil.equipamiento),
      actividades: texto(perfil.actividades),
      lesiones: texto(perfil.lesiones),
      condiciones: texto(perfil.condiciones),
    };
    const columnas = Object.keys(fila);
    await this.baseDatos.ejecutarLote([
      {
        sql: `INSERT INTO perfil (id, ${columnas.join(', ')})
              VALUES (1, ${columnas.map(() => '?').join(', ')})
              ON CONFLICT(id) DO UPDATE SET
                ${columnas.map((c) => `${c} = excluded.${c}`).join(', ')}`,
        valores: Object.values(fila),
      },
      ...(peso ? [sentenciaPeso(peso.fecha, peso.kg)] : []),
    ]);
    this.cambios.update((n) => n + 1);
  }
}
