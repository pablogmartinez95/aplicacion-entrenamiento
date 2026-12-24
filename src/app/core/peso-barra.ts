export const PESO_BARRA_POR_DEFECTO = 20;
export const PESO_BARRA_MAXIMO = 50;

export function esPesoBarraValido(kg: number): boolean {
  return Number.isFinite(kg) && kg > 0 && kg <= PESO_BARRA_MAXIMO;
}

/** Interpreta lo que escribió el usuario; admite coma o punto decimal. */
export function leerPesoBarra(texto: string): number | null {
  const kg = Number(texto.trim().replace(',', '.'));
  return esPesoBarraValido(kg) ? kg : null;
}
