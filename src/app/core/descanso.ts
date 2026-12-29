/** Lo que falta para el objetivo o, sin objetivo, lo que va. */
export function segundosEnPantalla(
  inicioMs: number,
  objetivoSeg: number | null,
  ahoraMs: number,
): number {
  const pasados = segundosDesde(inicioMs, ahoraMs);
  return objetivoSeg === null ? pasados : Math.max(0, objetivoSeg - pasados);
}

/** Lo que se anota: nunca más que el objetivo, aunque el aviso llegue tarde. */
export function segundosDescansados(
  inicioMs: number,
  objetivoSeg: number | null,
  ahoraMs: number,
): number {
  const pasados = segundosDesde(inicioMs, ahoraMs);
  return objetivoSeg === null ? pasados : Math.min(pasados, objetivoSeg);
}

function segundosDesde(inicioMs: number, ahoraMs: number): number {
  return Math.max(0, Math.floor((ahoraMs - inicioMs) / 1000));
}

/** Por ejemplo: `2:05` o `1:05:09`. */
export function reloj(segundos: number): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  return `${horas ? `${horas}:${dos(minutos)}` : minutos}:${dos(segundos % 60)}`;
}
