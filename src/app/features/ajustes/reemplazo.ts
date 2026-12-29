import { Copia } from '../../data/copia-datos';
import { CopiasRepository } from '../../data/copias.repository';
import { Archivos } from '../../platform/archivos';

/**
 * Cambia los datos por los de la copia, guardando antes los actuales. Si no se pueden guardar,
 * no toca nada; si no se pueden reemplazar, se conserva la copia previa que ya había.
 */
export async function reemplazarConCopia(
  copias: Pick<CopiasRepository, 'exportar' | 'reemplazar'>,
  archivos: Pick<Archivos, 'guardarCopiaPrevia' | 'borrarCopiaPrevia' | 'borrarOtrasCopias'>,
  copia: Copia,
): Promise<void> {
  const nueva = await archivos.guardarCopiaPrevia(await copias.exportar());
  try {
    await copias.reemplazar(copia);
  } catch (error) {
    await archivos.borrarCopiaPrevia(nueva).catch(console.error);
    throw error;
  }
  // Que sobre una copia vieja no es un fallo.
  await archivos.borrarOtrasCopias(nueva).catch(console.error);
}
