/** Devuelve `false` si el sistema no deja copiar, para ofrecer hacerlo a mano. */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch (error) {
    console.error('No se pudo copiar al portapapeles', error);
    return false;
  }
}
