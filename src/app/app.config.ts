import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, RouteReuseStrategy } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';
import { routes } from './app.routes';
import { Arranque } from './arranque';
import { AjustesRepository, SqliteAjustesRepository } from './data/ajustes.repository';
import { BaseDatos } from './data/base-datos';
import { SqliteBaseDatos } from './data/sqlite-base-datos';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideIonicAngular({}),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: BaseDatos, useClass: SqliteBaseDatos },
    { provide: AjustesRepository, useClass: SqliteAjustesRepository },
    provideAppInitializer(() => inject(Arranque).iniciar()),
  ],
};
