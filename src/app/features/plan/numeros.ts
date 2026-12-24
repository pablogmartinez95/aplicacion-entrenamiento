/** Lo escrito en un campo numérico; vacío no es cero. Admite coma decimal. */
export function aNumero(valor: string | number | null | undefined): number {
  const texto = String(valor ?? '').trim();
  return texto === '' ? NaN : Number(texto.replace(',', '.'));
}

/** Para mostrarlo de vuelta en el campo. */
export function aCampo(numero: number): string {
  return Number.isFinite(numero) ? String(numero) : '';
}
