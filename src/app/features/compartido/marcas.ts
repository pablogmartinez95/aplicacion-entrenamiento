import { TipoRecord } from '../../core/records';

/** Por ejemplo: `62,5 kg`. El 1RM y el volumen son aproximados: con un decimal alcanza. */
export function textoMarca(tipo: TipoRecord, kg: number): string {
  return `${kg.toLocaleString('es', { maximumFractionDigits: tipo === 'peso' ? 2 : 1 })} kg`;
}
