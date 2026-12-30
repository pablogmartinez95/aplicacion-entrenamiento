import { TestBed } from '@angular/core/testing';
import { Perfil, perfilVacio } from '../core/perfil';
import { BaseDatos } from './base-datos';
import { crearBaseDatos } from './base-de-prueba';
import { PerfilRepository, SqlitePerfilRepository } from './perfil.repository';

async function crear() {
  const base = await crearBaseDatos();
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: BaseDatos, useValue: base.baseDatos },
      { provide: PerfilRepository, useClass: SqlitePerfilRepository },
    ],
  });
  return { ...base, repositorio: TestBed.inject(PerfilRepository) };
}

const perfil: Perfil = {
  ...perfilVacio(),
  fechaNacimiento: '1990-05-10',
  nombre: 'Ana',
  alturaCm: 175,
  nivel: 'medio',
  dias: 4,
};

describe('SqlitePerfilRepository', () => {
  it('no hay perfil al principio', async () => {
    const { repositorio } = await crear();

    expect(await repositorio.obtener()).toBeNull();
  });

  it('guarda y reemplaza el único perfil', async () => {
    const { repositorio, consultar } = await crear();

    await repositorio.guardar(perfil);
    expect(await repositorio.obtener()).toEqual(perfil);

    await repositorio.guardar({ ...perfil, nombre: ' ', objetivo: ' Fuerza ' });
    expect(await repositorio.obtener()).toEqual({ ...perfil, nombre: '', objetivo: 'Fuerza' });
    expect(consultar('SELECT id FROM perfil')).toEqual([{ id: 1 }]);
    expect(repositorio.cambios()).toBe(2);
  });

  it('anota el peso sin borrar lo demás del día', async () => {
    const { repositorio, consultar, ejecutar } = await crear();
    ejecutar(`INSERT INTO registro_diario (fecha, energia) VALUES ('2026-12-29', 7)`);

    await repositorio.guardar(perfil, { fecha: '2026-12-29', kg: 70.5 });

    expect(consultar('SELECT peso_kg, energia FROM registro_diario')).toEqual([
      { peso_kg: 70.5, energia: 7 },
    ]);
  });
});
