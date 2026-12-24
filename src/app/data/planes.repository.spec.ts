import { TestBed } from '@angular/core/testing';
import { rutina } from '../core/datos-de-prueba';
import { contenidoVacio } from '../core/plan';
import { BaseDatos, Sentencia, ValorSql } from './base-datos';
import { Plan, PlanesRepository, SqlitePlanesRepository } from './planes.repository';

const contenido = { ...contenidoVacio(), rutinas: [rutina()] };
const cambiado = { ...contenido, rutinas: [rutina({ nombre: 'Pierna' })] };

function crear(anterior: Partial<Plan> | null = null) {
  const baseDatos = {
    consultar: vi.fn(async (_sql: string, _valores?: ValorSql[]) => [{ id: 'version-1' }]),
    ejecutarLote: vi.fn(async (_sentencias: Sentencia[]) => undefined),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: BaseDatos, useValue: baseDatos },
      { provide: PlanesRepository, useClass: SqlitePlanesRepository },
    ],
  });
  const repositorio = TestBed.inject(PlanesRepository);
  vi.spyOn(repositorio, 'obtener').mockResolvedValue(
    anterior && {
      id: 'p',
      nombre: 'Plan',
      activo: false,
      fechaActivacion: null,
      version: 1,
      contenido,
      ...anterior,
    },
  );
  const lote = () => baseDatos.ejecutarLote.mock.calls[0][0];
  const sql = () => lote().map((s) => s.sql.trim().split(/\s+/).slice(0, 3).join(' '));
  const valoresDe = (inicio: string) => lote().find((s) => s.sql.startsWith(inicio))!.valores!;
  return { repositorio, lote, sql, valoresDe };
}

describe('SqlitePlanesRepository.guardar', () => {
  it('crea el plan con su primera versión', async () => {
    const { repositorio, sql, valoresDe } = crear();

    const id = await repositorio.guardar({ nombre: '  Mi   plan ', contenido });

    expect(valoresDe('INSERT INTO plan (')).toEqual([id, 'Mi plan']);
    expect(valoresDe('INSERT INTO plan_version')[2]).toBe(1);
    expect(sql()).toContain('INSERT INTO ejercicio_planificado');
    expect(repositorio.cambios()).toBe(1);
  });

  it('reemplaza la versión de un plan que nunca se activó', async () => {
    const { repositorio, sql, valoresDe } = crear({});

    await repositorio.guardar({ id: 'p', nombre: 'Plan', contenido: cambiado });

    expect(sql().slice(1, 4)).toEqual([
      'DELETE FROM ejercicio_planificado',
      'DELETE FROM rutina',
      'DELETE FROM plan_version',
    ]);
    expect(valoresDe('INSERT INTO plan_version')[2]).toBe(1);
  });

  it('agrega una versión si ya se activó y conserva la clave de la rutina', async () => {
    const { repositorio, sql, valoresDe } = crear({ fechaActivacion: '2026-01-05' });

    await repositorio.guardar({ id: 'p', nombre: 'Plan', contenido: cambiado });

    expect(sql().some((s) => s.startsWith('DELETE'))).toBe(false);
    expect(valoresDe('INSERT INTO plan_version')[2]).toBe(2);
    expect(valoresDe('INSERT INTO rutina')[2]).toBe('a');
  });

  it('no crea versión si solo cambia el nombre', async () => {
    const { repositorio, lote } = crear({ fechaActivacion: '2026-01-05' });

    await repositorio.guardar({ id: 'p', nombre: 'Otro nombre', contenido });

    expect(lote()).toHaveLength(1);
  });
});
