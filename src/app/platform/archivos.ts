import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/** Carpeta privada de la app para las copias hechas antes de importar. */
const CARPETA = 'copias';
/** El nombre lleva el momento en que se hizo, en milisegundos. */
const NOMBRE_COPIA = /^previa-(\d+)\.json$/;

export interface CopiaPrevia {
  nombre: string;
  fecha: Date;
}

@Injectable({ providedIn: 'root' })
export class Archivos {
  /** Abre el menú de compartir; en el navegador, lo descarga. */
  async compartir(nombre: string, texto: string): Promise<void> {
    if (Capacitor.getPlatform() === 'web') {
      const enlace = document.createElement('a');
      enlace.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
      enlace.download = nombre;
      enlace.click();
      // Sin demora, algunos navegadores cancelan la descarga.
      setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000);
      return;
    }
    const { uri } = await Filesystem.writeFile({
      path: nombre,
      data: texto,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    try {
      await Share.share({ files: [uri] });
    } catch (error) {
      // Cerrar el menú sin elegir nada no es un fallo.
      if (!(error instanceof Error && /cancel/i.test(error.message))) {
        throw error;
      }
    }
  }

  async guardarCopiaPrevia(texto: string): Promise<string> {
    const nombre = `previa-${Date.now()}.json`;
    await Filesystem.writeFile({
      path: `${CARPETA}/${nombre}`,
      data: texto,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return nombre;
  }

  async ultimaCopiaPrevia(): Promise<CopiaPrevia | null> {
    const [ultima] = await this.copiasPrevias();
    return ultima ?? null;
  }

  async leerCopiaPrevia(nombre: string): Promise<string> {
    const { data } = await Filesystem.readFile({
      path: `${CARPETA}/${nombre}`,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    return data as string;
  }

  async borrarCopiaPrevia(nombre: string): Promise<void> {
    await Filesystem.deleteFile({ path: `${CARPETA}/${nombre}`, directory: Directory.Data });
  }

  async borrarOtrasCopias(conservar: string): Promise<void> {
    for (const { nombre } of await this.copiasPrevias()) {
      if (nombre !== conservar) {
        await this.borrarCopiaPrevia(nombre);
      }
    }
  }

  /** De la más nueva a la más vieja. */
  private async copiasPrevias(): Promise<CopiaPrevia[]> {
    let archivos;
    try {
      ({ files: archivos } = await Filesystem.readdir({
        path: CARPETA,
        directory: Directory.Data,
      }));
    } catch {
      // La carpeta no existe hasta que se guarda la primera copia.
      return [];
    }
    return archivos
      .flatMap(({ name }) => {
        const momento = NOMBRE_COPIA.exec(name)?.[1];
        return momento ? [{ nombre: name, fecha: new Date(Number(momento)) }] : [];
      })
      .sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
  }
}
