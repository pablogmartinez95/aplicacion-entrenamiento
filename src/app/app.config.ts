import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, RouteReuseStrategy, withRouterConfig } from '@angular/router';
import { IonicRouteStrategy } from '@ionic/angular/ionic-route-strategy';
import { provideIonicAngular } from '@ionic/angular/provide';
import { routes } from './app.routes';
import { Arranque } from './arranque';
import { AjustesRepository, SqliteAjustesRepository } from './data/ajustes.repository';
import { BaseDatos } from './data/base-datos';
import { CopiasRepository, SqliteCopiasRepository } from './data/copias.repository';
import { EjerciciosRepository, SqliteEjerciciosRepository } from './data/ejercicios.repository';
import { PerfilRepository, SqlitePerfilRepository } from './data/perfil.repository';
import { PlanesRepository, SqlitePlanesRepository } from './data/planes.repository';
import { RegistrosRepository, SqliteRegistrosRepository } from './data/registros.repository';
import { SesionesRepository, SqliteSesionesRepository } from './data/sesiones.repository';
import { SqliteBaseDatos } from './data/sqlite-base-datos';
import { TEXTOS } from './textos';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // `computed` devuelve bien el historial si se cancela una salida con "atrás".
    provideRouter(routes, withRouterConfig({ canceledNavigationResolution: 'computed' })),
    provideIonicAngular({ backButtonText: TEXTOS.app.atras }),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: BaseDatos, useClass: SqliteBaseDatos },
    { provide: PerfilRepository, useClass: SqlitePerfilRepository },
    { provide: EjerciciosRepository, useClass: SqliteEjerciciosRepository },
    { provide: PlanesRepository, useClass: SqlitePlanesRepository },
    { provide: SesionesRepository, useClass: SqliteSesionesRepository },
    { provide: RegistrosRepository, useClass: SqliteRegistrosRepository },
    { provide: CopiasRepository, useClass: SqliteCopiasRepository },
    { provide: AjustesRepository, useClass: SqliteAjustesRepository },
    provideAppInitializer(() => inject(Arranque).iniciar()),
  ],
};
