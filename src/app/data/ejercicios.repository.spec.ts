import { TestBed } from '@angular/core/testing';
import { BaseDatos, Sentencia, ValorSql } from './base-datos';
import { CATALOGO, VERSION_CATALOGO } from './catalogo';
import { EjerciciosRepository, SqliteEjerciciosRepository } from './ejercicios.repository';

function crear(filas: unknown[] = []) {
  const baseDatos = {
    consultar: vi.fn(async (_sql: string, _valores?: ValorSql[]) => filas),
    ejecutar: vi.fn(async (_sql: string, _valores?: ValorSql[]) => undefined),
    ejecutarLote: vi.fn(async (_sentencias: Sentencia[]) => undefined),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: BaseDatos, useValue: baseDatos },
      { provide: EjerciciosRepository, useClass: SqliteEjerciciosRepository },
    ],
  });
  return { baseDatos, repositorio: TestBed.inject(EjerciciosRepository) };
}

describe('SqliteEjerciciosRepository', () => {
  it('convierte la marca de ejercicio propio en booleano', async () => {
    const { repositorio } = crear([{ id: 'a', propio: 1 }]);

    expect(await repositorio.listar()).toEqual([{ id: 'a', propio: true }]);
  });

  it('asigna un id a un ejercicio nuevo y limpia el nombre', async () => {
    const { repositorio, baseDatos } = crear();

    const creado = await repositorio.guardar({
      nombre: '  Remo   raro ',
      tipo: 'otro',
      grupo: 'espalda',
    });

    const [id, nombre] = baseDatos.ejecutar.mock.calls[0][1]!;
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(nombre).toBe('Remo raro');
    expect(creado).toBe(id);
  });

  it('carga el catálogo y anota su versión en un solo lote', async () => {
    const { repositorio, baseDatos } = crear();

    await repositorio.sincronizarCatalogo();

    const lote = baseDatos.ejecutarLote.mock.calls[0][0];
    expect(lote).toHaveLength(CATALOGO.length + 2);
    expect(lote.at(-1)!.valores).toEqual(['version_catalogo', String(VERSION_CATALOGO)]);
  });

  it('no hace nada si el catálogo ya está al día', async () => {
    const { repositorio, baseDatos } = crear([{ valor: String(VERSION_CATALOGO) }]);

    await repositorio.sincronizarCatalogo();

    expect(baseDatos.ejecutarLote).not.toHaveBeenCalled();
  });
});
