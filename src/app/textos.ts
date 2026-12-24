/** Textos de la interfaz, separados del código para poder traducirlos. */
export const TEXTOS = {
  app: {
    errorTitulo: 'No se pudieron cargar tus datos',
    errorDetalle: 'Cierra la app y vuelve a abrirla. Si sigue fallando, no borres sus datos.',
    reintentar: 'Reintentar',
  },
  hoy: { titulo: 'Hoy', vacio: 'Aquí verás la rutina del día y tu registro diario.' },
  plan: { titulo: 'Plan', vacio: 'Aquí podrás crear, importar y activar tu plan.' },
  ejercicios: {
    titulo: 'Ejercicios',
    vacio: 'Aquí estará el catálogo y el historial de cada ejercicio.',
  },
  progreso: { titulo: 'Progreso', vacio: 'Aquí verás tu peso corporal y tus sesiones.' },
  ajustes: { titulo: 'Ajustes', vacio: 'Aquí podrás configurar los avisos y tus datos.' },
  carga: { corporal: 'Corporal' },
} as const;
