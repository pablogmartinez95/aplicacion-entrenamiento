export type ValorSql = string | number | null;

/** Acceso a la base de datos. Los repositorios dependen de esta clase, no del plugin. */
export abstract class BaseDatos {
  abstract abrir(): Promise<void>;
  abstract consultar<T>(sql: string, valores?: ValorSql[]): Promise<T[]>;
  abstract ejecutar(sql: string, valores?: ValorSql[]): Promise<void>;
}
