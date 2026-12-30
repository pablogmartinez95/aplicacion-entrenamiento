import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

let interceptor: (() => boolean) | null = null;

/**
 * Para una pantalla con pasos propios. `atender` devuelve `false` si no hay a dónde volver.
 * Devuelve cómo dejar de interceptar.
 */
export function interceptarAtras(atender: () => boolean): () => void {
  interceptor = atender;
  return () => {
    interceptor = null;
  };
}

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
    } else if (interceptor?.()) {
      return;
    } else if (canGoBack) {
      window.history.back();
    } else {
      void App.exitApp();
    }
  });
}
