import { TestBed } from '@angular/core/testing';
import { registroVacio } from '../core/registro';
import { BaseDatos, ValorSql } from './base-datos';
import { RegistrosRepository, SqliteRegistrosRepository } from './registros.repository';

function crear() {
  const baseDatos = {
    consultar: vi.fn(async (_sql: string, _valores?: ValorSql[]): Promise<object[]> => []),
    ejecutar: vi.fn(async (_sql: string, _valores?: ValorSql[]) => undefined),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: BaseDatos, useValue: baseDatos },
      { provide: RegistrosRepository, useClass: SqliteRegistrosRepository },
    ],
  });
  return { repositorio: TestBed.inject(RegistrosRepository), baseDatos };
}

describe('SqliteRegistrosRepository', () => {
  it('guarda el día con un valor por cada parámetro', async () => {
    const { repositorio, baseDatos } = crear();

    await repositorio.guardar({
      ...registroVacio('2026-01-05'),
      pesoKg: 80.5,
      molestias: ' Hombro ',
    });

    const [sql, valores] = baseDatos.ejecutar.mock.calls[0];
    expect(sql).toContain('INSERT INTO registro_diario');
    expect(valores).toEqual(['2026-01-05', 80.5, null, null, null, null, null, 'Hombro']);
    expect(valores!.length).toBe(sql.match(/\?/g)!.length);
    expect(repositorio.cambios()).toBe(1);
  });

  it('borra el día si queda vacío', async () => {
    const { repositorio, baseDatos } = crear();

    await repositorio.guardar(registroVacio('2026-01-05'));

    expect(baseDatos.ejecutar).toHaveBeenCalledWith('DELETE FROM registro_diario WHERE fecha = ?', [
      '2026-01-05',
    ]);
  });

  it('pide solo los días con peso, en orden', async () => {
    const { repositorio, baseDatos } = crear();
    baseDatos.consultar.mockResolvedValueOnce([{ fecha: '2026-01-05', kg: 80 }]);

    expect(await repositorio.pesos()).toEqual([{ fecha: '2026-01-05', kg: 80 }]);
    expect(baseDatos.consultar.mock.calls[0][0]).toContain('peso_kg IS NOT NULL ORDER BY fecha');
  });

  it('lee la fila del día', async () => {
    const { repositorio, baseDatos } = crear();
    baseDatos.consultar.mockResolvedValueOnce([
      {
        fecha: '2026-01-05',
        peso_kg: 80,
        sueno_horas: 7.5,
        sueno_calidad: 8,
        energia: 7,
        hambre: 5,
        estres: 3,
        molestias: null,
      },
    ]);

    expect(await repositorio.obtener('2026-01-05')).toEqual({
      fecha: '2026-01-05',
      pesoKg: 80,
      suenoHoras: 7.5,
      suenoCalidad: 8,
      energia: 7,
      hambre: 5,
      estres: 3,
      molestias: '',
    });
    expect(await repositorio.obtener('2026-01-06')).toBeNull();
  });
});
