/** Textos de la interfaz, separados del código para poder traducirlos. */
export const TEXTOS = {
  app: {
    errorTitulo: 'No se pudieron cargar tus datos',
    errorDetalle: 'Cierra la app y vuelve a abrirla. Si sigue fallando, no borres sus datos.',
    reintentar: 'Reintentar',
  },
  hoy: { titulo: 'Hoy', vacio: 'Aquí verás la rutina del día y tu registro diario.' },
  plan: { titulo: 'Plan', vacio: 'Aquí podrás crear, importar y activar tu plan.' },
  ejercicios: { titulo: 'Ejercicios', vacio: 'Aquí estará el catálogo y el historial de cada ejercicio.' },
  progreso: { titulo: 'Progreso', vacio: 'Aquí verás tu peso corporal y tus sesiones.' },
  ajustes: {
    titulo: 'Ajustes',
    pesoBarra: 'Peso de la barra (kg)',
    guardar: 'Guardar',
    guardado: 'Guardado.',
    pesoNoValido: 'Ingresa un número mayor que 0 y de hasta 50.',
    errorGuardar: 'No se pudo guardar.',
  },
} as const;
