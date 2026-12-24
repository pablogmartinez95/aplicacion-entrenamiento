import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

/** Botón "atrás" de Android: vuelve a la pantalla anterior o cierra la app. */
export function escucharBotonAtras(): void {
  if (Capacitor.getPlatform() !== 'android') {
    return;
  }
  void App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    } else {
      void App.exitApp();
    }
  });
}
