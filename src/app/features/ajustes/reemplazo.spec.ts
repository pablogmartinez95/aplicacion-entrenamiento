import { Copia } from '../../data/copia-datos';
import { reemplazarConCopia } from './reemplazo';

const copia = {} as Copia;

function crear() {
  const pasos: string[] = [];
  const copias = {
    exportar: vi.fn(async () => 'actual'),
    reemplazar: vi.fn(async () => void pasos.push('reemplazar')),
  };
  const archivos = {
    guardarCopiaPrevia: vi.fn(async (_texto: string) => {
      pasos.push('guardar');
      return 'nueva';
    }),
    borrarCopiaPrevia: vi.fn(async (_nombre: string) => void pasos.push('borrar nueva')),
    borrarOtrasCopias: vi.fn(async (_conservar: string) => void pasos.push('borrar viejas')),
  };
  return { pasos, copias, archivos };
}

describe('reemplazarConCopia', () => {
  it('guarda lo actual antes de reemplazar y deja solo esa copia', async () => {
    const { pasos, copias, archivos } = crear();

    await reemplazarConCopia(copias, archivos, copia);

    expect(pasos).toEqual(['guardar', 'reemplazar', 'borrar viejas']);
    expect(archivos.guardarCopiaPrevia).toHaveBeenCalledWith('actual');
    expect(archivos.borrarOtrasCopias).toHaveBeenCalledWith('nueva');
  });

  it('no toca los datos si no puede guardar la copia', async () => {
    const { copias, archivos } = crear();
    archivos.guardarCopiaPrevia.mockRejectedValue(new Error('sin espacio'));

    await expect(reemplazarConCopia(copias, archivos, copia)).rejects.toThrow('sin espacio');

    expect(copias.reemplazar).not.toHaveBeenCalled();
  });

  it('conserva la copia anterior si falla el reemplazo', async () => {
    const { copias, archivos } = crear();
    copias.reemplazar.mockRejectedValue(new Error('falló'));

    await expect(reemplazarConCopia(copias, archivos, copia)).rejects.toThrow('falló');

    expect(archivos.borrarCopiaPrevia).toHaveBeenCalledWith('nueva');
    expect(archivos.borrarOtrasCopias).not.toHaveBeenCalled();
  });
});
