import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Arranque } from '../../arranque';

/** Lleva al alta mientras no haya perfil. */
export const exigePerfil: CanActivateFn = () =>
  inject(Arranque).conPerfil() || inject(Router).parseUrl('/alta');

/** El alta se hace una sola vez. */
export const soloSinPerfil: CanActivateFn = () =>
  !inject(Arranque).conPerfil() || inject(Router).parseUrl('/tabs/hoy');
