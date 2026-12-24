import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

/** Botón "atrás" de Android: cierra el diálogo abierto, vuelve a la pantalla anterior o sale. */
export function escucharBotonAtras(): void {
  if (Capacitor.getPlatform() !== 'android') {
    return;
  }
  void App.addListener('backButton', ({ canGoBack }) => {
    const abiertos = document.querySelectorAll<HTMLIonModalElement>(
      'ion-action-sheet:not(.overlay-hidden), ion-alert:not(.overlay-hidden), ion-modal:not(.overlay-hidden)',
    );
    if (abiertos.length > 0) {
      void abiertos[abiertos.length - 1].dismiss();
    } else if (canGoBack) {
      window.history.back();
    } else {
      void App.exitApp();
    }
  });
}
