import { TestBed } from '@angular/core/testing';
import { AjustesRepository, SqliteAjustesRepository } from './ajustes.repository';
import { BaseDatos, Sentencia, ValorSql } from './base-datos';

function crear() {
  const baseDatos = {
    consultar: vi.fn(async (_sql: string, _valores?: ValorSql[]): Promise<object[]> => []),
    ejecutarLote: vi.fn(async (_sentencias: Sentencia[]) => undefined),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: BaseDatos, useValue: baseDatos },
      { provide: AjustesRepository, useClass: SqliteAjustesRepository },
    ],
  });
  return { repositorio: TestBed.inject(AjustesRepository), baseDatos };
}

describe('SqliteAjustesRepository', () => {
  it('sin nada guardado, los avisos están apagados', async () => {
    const { repositorio } = crear();

    expect(await repositorio.avisos()).toEqual({
      descanso: false,
      entrenamiento: false,
      hora: '18:00',
    });
  });

  it('lee lo guardado e ignora una hora inválida', async () => {
    const { repositorio, baseDatos } = crear();
    baseDatos.consultar.mockResolvedValueOnce([
      { clave: 'aviso_descanso', valor: '1' },
      { clave: 'aviso_hora', valor: '99:00' },
    ]);

    expect(await repositorio.avisos()).toEqual({
      descanso: true,
      entrenamiento: false,
      hora: '18:00',
    });
  });

  it('guarda solo lo que cambia', async () => {
    const { repositorio, baseDatos } = crear();

    await repositorio.guardarAvisos({ entrenamiento: true, hora: '07:15' });

    expect(baseDatos.ejecutarLote.mock.calls[0][0].map((s) => s.valores)).toEqual([
      ['aviso_entrenamiento', '1'],
      ['aviso_hora', '07:15'],
    ]);
    expect(repositorio.cambios()).toBe(1);
  });
});
