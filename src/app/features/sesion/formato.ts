import { mostrarCarga } from '../../core/carga';
import { reloj } from '../../core/descanso';
import { Esfuerzo, Serie, TipoEjercicio } from '../../core/serie';
import { TEXTOS } from '../../textos';

function textoEsfuerzo(esfuerzo: Esfuerzo): string {
  if ('rpe' in esfuerzo) {
    return `RPE ${esfuerzo.rpe.toLocaleString('es')}`;
  }
  return `RIR ${esfuerzo.rir === 'mas-de-2' ? TEXTOS.sesion.masDeDos.toLowerCase() : esfuerzo.rir}`;
}

function textoDuracion(segundos: number): string {
  if (segundos < 60) {
    return `${segundos} s`;
  }
  const resto = segundos % 60;
  return `${Math.floor(segundos / 60)} min${resto ? ` ${resto} s` : ''}`;
}

/** Por ejemplo: `60 kg × 8 · RIR 2`. */
export function resumenSerie(tipo: TipoEjercicio, serie: Serie): string {
  const medida =
    serie.repeticiones === null ? textoDuracion(serie.duracionSeg!) : String(serie.repeticiones);
  const carga = mostrarCarga(tipo, serie.kg);
  return [
    carga ? `${carga} × ${medida}` : serie.repeticiones === null ? medida : `${medida} reps`,
    serie.porLado ? TEXTOS.planificado.resumenPorLado : null,
    serie.distanciaM ? `${(serie.distanciaM / 1000).toLocaleString('es')} km` : null,
    serie.esfuerzo ? textoEsfuerzo(serie.esfuerzo) : null,
    serie.tipo === 'normal' ? null : TEXTOS.sesion.tiposSerie[serie.tipo],
    serie.nota ?? null,
    serie.descansoSeg == null ? null : `${TEXTOS.planificado.descanso} ${reloj(serie.descansoSeg)}`,
  ]
    .filter((parte) => parte !== null)
    .join(' · ');
}
