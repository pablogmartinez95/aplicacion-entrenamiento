import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, RouteReuseStrategy } from '@angular/router';
import { IonicRouteStrategy } from '@ionic/angular/ionic-route-strategy';
import { provideIonicAngular } from '@ionic/angular/provide';
import { routes } from './app.routes';
import { Arranque } from './arranque';
import { BaseDatos } from './data/base-datos';
import { EjerciciosRepository, SqliteEjerciciosRepository } from './data/ejercicios.repository';
import { SqliteBaseDatos } from './data/sqlite-base-datos';
import { TEXTOS } from './textos';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideIonicAngular({ backButtonText: TEXTOS.app.atras }),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: BaseDatos, useClass: SqliteBaseDatos },
    { provide: EjerciciosRepository, useClass: SqliteEjerciciosRepository },
    provideAppInitializer(() => inject(Arranque).iniciar()),
  ],
};
