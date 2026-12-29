/** Por ejemplo: `lun, 5 ene 2026`. */
export function textoFecha(fecha: string): string {
  return formatear(fecha, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/** Sin el día de la semana, para los ejes y los puntos de un gráfico. */
export function textoFechaCorta(fecha: string): string {
  return formatear(fecha, { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatear(fecha: string, opciones: Intl.DateTimeFormatOptions): string {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es', opciones);
}
