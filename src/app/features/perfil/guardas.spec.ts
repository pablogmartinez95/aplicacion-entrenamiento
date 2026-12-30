import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { routes } from '../../app.routes';
import { Arranque } from '../../arranque';
import { exigePerfil, soloSinPerfil } from './guardas';

function probar(guarda: typeof exigePerfil, conPerfil: boolean): string | boolean {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: Arranque, useValue: { conPerfil: () => conPerfil } },
      { provide: Router, useValue: { parseUrl: (url: string) => url } },
    ],
  });
  return TestBed.runInInjectionContext(
    () => guarda({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot) as string | boolean,
  );
}

describe('guardas del perfil', () => {
  it('sin perfil lleva al alta', () => {
    expect(probar(exigePerfil, false)).toBe('/alta');
    expect(probar(soloSinPerfil, false)).toBe(true);
  });

  it('con perfil no vuelve al alta', () => {
    expect(probar(exigePerfil, true)).toBe(true);
    expect(probar(soloSinPerfil, true)).toBe('/tabs/hoy');
  });

  it('todas las pantallas piden el perfil', () => {
    const pantallas = routes.filter((r) => r.path !== 'alta' && r.path !== '**');

    expect(pantallas.every((r) => r.canActivate?.includes(exigePerfil))).toBe(true);
  });
});
