import { ContenidoPlan, EjercicioPlanificado, ErrorPlan, Rango } from '../../core/plan';
import { Progresion } from '../../core/sugerencia';
import { TEXTOS } from '../../textos';

function rango([minimo, maximo]: Rango): string {
  return minimo === maximo ? `${minimo}` : `${minimo}–${maximo}`;
}

export function textoProgresion(progresion: Progresion): string {
  const nombre = TEXTOS.progresiones[progresion.tipo];
  return progresion.tipo === 'semanal'
    ? `${nombre} (${progresion.incrementoKg.toLocaleString('es')} kg)`
    : nombre;
}

/** Por ejemplo: `3 × 8–12 · RIR 2 · descanso 180 s`. */
export function resumenPlanificado(e: EjercicioPlanificado): string {
  const objetivo = e.repeticiones ? rango(e.repeticiones) : `${rango(e.duracionSeg!)} s`;
  return [
    `${e.series} × ${objetivo}`,
    e.porLado ? TEXTOS.planificado.resumenPorLado : null,
    e.esfuerzo ? `${e.esfuerzo.escala.toUpperCase()} ${rango(e.esfuerzo.rango)}` : null,
    e.descansoSeg ? `${TEXTOS.planificado.descanso} ${rango(e.descansoSeg)} s` : null,
    e.progresion ? textoProgresion(e.progresion) : null,
  ]
    .filter((parte) => parte !== null)
    .join(' · ');
}

export function resumenCiclo({ ciclo }: ContenidoPlan): string {
  if (ciclo === null) {
    return TEXTOS.plan.sinCiclo;
  }
  const semanas = TEXTOS.plan.ciclo(ciclo.semanas);
  return ciclo.descarga ? `${semanas}, ${TEXTOS.plan.descarga(ciclo.descarga.semana)}` : semanas;
}

/** El mensaje nombra la rutina que tiene el problema. */
export function textoError(error: ErrorPlan, contenido: ContenidoPlan): string {
  const mensaje = TEXTOS.plan.errores[error.tipo];
  if (!('rutina' in error)) {
    return mensaje;
  }
  const nombre = contenido.rutinas[error.rutina].nombre.trim();
  return `${TEXTOS.plan.rutina} ${nombre || error.rutina + 1}: ${mensaje}`;
}
