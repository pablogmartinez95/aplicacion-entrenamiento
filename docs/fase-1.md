# Fase 1: Entrenamiento

Diseño detallado de la primera versión utilizable de [OpenFit](../README.md). Los ejemplos usan valores ficticios.

La app empieza de cero: no importa historiales anteriores.

## 1. Pantallas

| Pantalla | Contenido |
|---|---|
| Alta | Perfil por pasos; comprueba la mayoría de edad |
| Hoy | Rutina del día, semana del ciclo y registro diario; permite elegir otra rutina |
| Sesión | Ejercicios y series con la referencia anterior al lado, temporizador, y opciones para sustituir, omitir o agregar |
| Resumen de sesión | Duración, series hechas y previstas, récords, rendimiento (1 a 10) y nota |
| Plan | Ver, crear, editar, importar, activar y consultar versiones |
| Ejercicios | Catálogo, ejercicios propios y detalle con historial total y por rutina |
| Progreso | Peso corporal con promedio semanal e historial de sesiones |
| Ajustes | Avisos, peso de la barra, incrementos, exportar e importar |

El catálogo incluye ejercicios de calistenia (dominadas, fondos, flexiones, etc.). Se registran como cualquier otro: con peso corporal, lastre o asistencia, o por tiempo.

### Registro diario

Rápido y opcional; cualquier campo puede quedar vacío:

- peso corporal;
- horas y calidad de sueño;
- energía, hambre y estrés (1 a 10);
- molestias.

## 2. Cómo se registra la carga

| Tipo | Qué se anota | Cómo se muestra |
|---|---|---|
| Barra | Discos por lado y peso de la barra (puede ser desconocido) | El total, o "20 por lado + barra" |
| Mancuerna | Peso de cada una | "2 × 18 kg" o "1 × 16 kg" |
| Máquina o polea | El número del equipo, en kg o lb; o los discos por lado si se carga con discos | Tal cual se anotó |
| Peso corporal | Lastre o asistencia | "Corporal +10 kg" |
| Sin carga | Nada | Solo repeticiones o tiempo |

Cada serie admite además:

- repeticiones (totales o por lado), tiempo y distancia;
- RIR (incluye "más de 2") o RPE;
- tipo de serie y grupo de superserie;
- una nota, por ejemplo para indicar la variante usada.

Se puede indicar el **equipo** usado, con una etiqueta opcional como "Polea 2".

## 3. Reglas de negocio

Viven en la capa `core`.

| Tema | Regla |
|---|---|
| Comparación | Solo entre series con el mismo ejercicio, equipo y tipo de carga. Las de calentamiento no cuentan |
| Referencia | Última sesión de la misma rutina. Un ejercicio sustituto usa su propio historial |
| Récords | Mejor peso, volumen y 1RM estimado (fórmula de Epley, solo con series de hasta 12 repeticiones) |
| Barra desconocida | No hay 1RM; se comparan los discos |
| Sugerencia de carga | Aparece si todas las series efectivas llegan al máximo del rango de repeticiones con al menos el RIR mínimo previsto. En barra propone 2,5 kg; el usuario puede aceptar, cambiar la cantidad o ignorarla |
| Descarga | La semana de descarga usa su propio porcentaje de series y RIR, y no sugiere subir la carga |
| Plan y realidad | Sustituir u omitir un ejercicio en una sesión no cambia el plan |
| Día sin registro | Se muestra como "sin datos", nunca como descanso ni como omisión |

## 4. Base de datos

SQLite, con fechas en formato ISO, identificadores UUID y migraciones numeradas.

| Tabla | Guarda |
|---|---|
| `perfil` | Datos del usuario |
| `ejercicio` | Catálogo y ejercicios propios, con su tipo de carga |
| `equipo` | Etiquetas de máquinas o barras, con el peso de la barra si se conoce |
| `plan` | Plan y cuál está activo |
| `plan_version` | Cada versión de un plan, con su ciclo y descarga |
| `rutina` | Nombre y día |
| `ejercicio_planificado` | Series y rangos de repeticiones, RIR, descanso y tiempo |
| `sesion` | Fecha, rutina, duración, rendimiento y nota |
| `sesion_ejercicio` | Copia de lo planificado, equipo usado y, si corresponde, qué ejercicio sustituye |
| `serie` | Carga, repeticiones, tiempo, distancia, esfuerzo, tipo, descanso y nota |
| `registro_diario` | Peso, sueño, energía, hambre, estrés y molestias |
| `ajuste` | Preferencias de la app |

Cada serie se guarda al registrarla, no al terminar la sesión.

## 5. Importar un plan por copiar/pegar

1. La app genera un prompt con el perfil (sin nombre ni apellido), el catálogo y el formato pedido. Avisa si incluye datos de salud.
2. El usuario lo lleva a su chat y pega la respuesta en la app.
3. La app extrae el JSON aunque venga con texto alrededor, lo valida y asocia los ejercicios al catálogo. Si alguno no coincide, el usuario lo resuelve.
4. Muestra una vista previa; el usuario acepta o rechaza.

Formato (versión 1):

```json
{
  "formato": "openfit.plan-entrenamiento",
  "version": 1,
  "nombre": "Torso-pierna 5 días",
  "ciclo": {
    "semanas": 5,
    "descarga": { "semana": 5, "reduccionSeries": 0.45, "rir": [3, 4] }
  },
  "rutinas": [
    {
      "nombre": "Torso A",
      "dia": "lunes",
      "ejercicios": [
        {
          "ejercicioId": "press-banca-barra",
          "nombre": "Press banca con barra",
          "series": 3,
          "repeticiones": [5, 8],
          "rir": [2, 2],
          "descansoSeg": [180, 180]
        }
      ]
    }
  ]
}
```

Los rangos se escriben como `[mínimo, máximo]`. Los ejercicios por tiempo usan `duracionSeg` en lugar de `repeticiones`; también se admiten `rpe` y `porLado`.

## 6. Exportar e importar datos

Un archivo JSON versionado con todos los datos, **sin API keys**. Importarlo reemplaza los datos actuales: la app pide confirmación y antes guarda una copia automática.

## 7. Orden de construcción

1. Proyecto base (lo crea el usuario); después, navegación y SQLite con migraciones.
2. Reglas de `core` con sus pruebas.
3. Perfil, catálogo y plan manual.
4. Sesión, temporizador, comparación y récords. **Desde aquí ya se puede usar para entrenar.**
5. Registro diario y progreso.
6. Importar plan por copiar/pegar.
7. Exportar e importar, avisos y sugerencias de carga.

Al crear el repositorio git hay que excluir la carpeta `privado/` en `.gitignore`.

## 8. Criterios de aceptación

- Un plan de 5 días con rangos, ejercicios por tiempo, ejercicios por lado y descarga se importa sin perder datos.
- 25 kg de discos por lado con una barra de 20 kg se muestran como 70 kg.
- Sustituir un ejercicio en una sesión no cambia el plan ni mezcla historiales.
- Con 3 × 12, RIR 2/2/1 y un objetivo de 8–12 con RIR 1–2, la app sugiere subir la carga.
- Con 3 × 10, RIR 2/1/0 y un objetivo de 6–10 con RIR 2, no lo sugiere.
- Dos máquinas distintas no comparten récords.
- Si la app se cierra durante una sesión, no se pierde ninguna serie.

## 9. Pendientes

- Elegir la fuente del catálogo de ejercicios, con licencia compatible (antes del paso 3).