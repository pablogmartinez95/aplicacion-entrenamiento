import { RegistroDiario } from '../../core/registro';
import { TEXTOS } from '../../textos';

/** Lo anotado en el día, en una línea; vacío si no hay nada. */
export function resumenRegistro(registro: RegistroDiario): string {
  const textos = TEXTOS.registro.resumen;
  const { pesoKg, suenoHoras, suenoCalidad, energia, hambre, estres, molestias } = registro;
  return [
    pesoKg === null ? null : `${pesoKg.toLocaleString('es')} kg`,
    suenoHoras === null ? null : textos.sueno(suenoHoras.toLocaleString('es')),
    suenoCalidad === null ? null : textos.calidad(suenoCalidad),
    energia === null ? null : textos.energia(energia),
    hambre === null ? null : textos.hambre(hambre),
    estres === null ? null : textos.estres(estres),
    molestias ? textos.molestias(molestias) : null,
  ]
    .filter((parte) => parte !== null)
    .join(' · ');
}
