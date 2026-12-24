/** En el orden de la semana del ciclo, que empieza en lunes. */
export const DIAS = [
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
  'domingo',
] as const;

export type Dia = (typeof DIAS)[number];

/** Fecha del teléfono como `AAAA-MM-DD`. `toISOString` usa UTC y podría dar otro día. */
export function fechaLocal(momento = new Date()): string {
  const dosCifras = (n: number) => String(n).padStart(2, '0');
  return `${momento.getFullYear()}-${dosCifras(momento.getMonth() + 1)}-${dosCifras(momento.getDate())}`;
}

export function diaDeLaSemana(fecha: string): Dia {
  // `getUTCDay` cuenta desde el domingo.
  const desdeDomingo = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  return DIAS[(desdeDomingo + 6) % 7];
}
