import { numeroDeSemana } from './ciclo';
import { Contexto } from './comparacion';
import { SesionAnterior } from './historial';
import { mejoresMarcas, TipoRecord } from './records';

export interface Peso {
  /** Fecha en formato ISO. */
  fecha: string;
  kg: number;
}

export interface PromedioSemanal {
  /** Número correlativo de la semana, de lunes a domingo. */
  semana: number;
  lunes: string;
  /** Día medio de los pesajes, para ubicar el promedio entre ellos. */
  dia: number;
  kg: number;
}

/** Días transcurridos desde 1970 hasta una fecha ISO. */
export function numeroDeDia(fecha: string): number {
  return Date.parse(`${fecha}T00:00:00Z`) / 86_400_000;
}

/** Solo las semanas con algún peso, de la más antigua a la más reciente. */
export function promediosSemanales(pesos: Peso[]): PromedioSemanal[] {
  const semanas = new Map<number, Peso[]>();
  for (const peso of pesos) {
    const semana = numeroDeSemana(peso.fecha);
    semanas.set(semana, [...(semanas.get(semana) ?? []), peso]);
  }
  return [...semanas]
    .sort(([a], [b]) => a - b)
    .map(([semana, deLaSemana]) => ({
      semana,
      // La semana 0 empezó el lunes 1969-12-29, tres días antes de 1970.
      lunes: new Date((semana * 7 - 3) * 86_400_000).toISOString().slice(0, 10),
      dia: promedio(deLaSemana.map((p) => numeroDeDia(p.fecha))),
      kg: promedio(deLaSemana.map((p) => p.kg)),
    }));
}

/** Separa donde falta una semana, para no dibujar lo que no se midió. */
export function tramosSeguidos(promedios: PromedioSemanal[]): PromedioSemanal[][] {
  const tramos: PromedioSemanal[][] = [];
  for (const actual of promedios) {
    const tramo = tramos.at(-1);
    if (tramo && actual.semana - tramo.at(-1)!.semana === 1) {
      tramo.push(actual);
    } else {
      tramos.push([actual]);
    }
  }
  return tramos;
}

/** Lunes de la semana en que empieza el periodo que termina hoy. */
export function inicioPeriodo(hoy: string, meses: number): string {
  const inicio = new Date(`${hoy}T00:00:00Z`);
  inicio.setUTCMonth(inicio.getUTCMonth() - meses);
  inicio.setUTCDate(inicio.getUTCDate() - ((inicio.getUTCDay() + 6) % 7));
  return inicio.toISOString().slice(0, 10);
}

/** La marca de cada sesión que la tenga, de la más antigua a la más reciente. */
export function marcasPorSesion(
  sesiones: SesionAnterior[],
  contexto: Contexto,
  tipo: TipoRecord,
): { fecha: string; kg: number }[] {
  return [...sesiones]
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .flatMap((sesion) => {
      const kg = mejoresMarcas([sesion], contexto)[tipo];
      return kg === null ? [] : [{ fecha: sesion.fecha, kg }];
    });
}

/** Valores redondos que abarcan todos los datos, para el eje vertical. */
export function marcasDeEje(valores: number[]): number[] {
  let minimo = Math.min(...valores);
  let maximo = Math.max(...valores);
  // Con un solo valor no hay rango: se abre uno alrededor.
  if (minimo === maximo) {
    minimo -= 1;
    maximo += 1;
  }
  const aproximado = (maximo - minimo) / 3;
  const magnitud = 10 ** Math.floor(Math.log10(aproximado));
  const paso = [1, 2, 2.5, 5, 10].find((p) => p * magnitud >= aproximado)! * magnitud;
  // El margen evita agregar un paso de más por el error de los decimales.
  const desde = Math.floor(minimo / paso + 1e-9);
  const hasta = Math.ceil(maximo / paso - 1e-9);
  return Array.from({ length: hasta - desde + 1 }, (_, i) =>
    Number(((desde + i) * paso).toFixed(6)),
  );
}

function promedio(valores: number[]): number {
  return valores.reduce((total, v) => total + v, 0) / valores.length;
}
