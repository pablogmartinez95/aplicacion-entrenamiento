# Fase 1: Entrenamiento

Diseño detallado de la primera versión utilizable de [OpenFit](../README.md). Los ejemplos usan valores ficticios.

La app empieza de cero: no importa historiales anteriores.

## 1. Pantallas

| Pantalla | Contenido |
|---|---|
| Alta | [Perfil](#perfil) por pasos; comprueba la mayoría de edad |
| Hoy | Rutina del día, semana del ciclo y registro diario; permite elegir otra rutina |
| Sesión | Ejercicios y series con la referencia anterior al lado, temporizador, y opciones para sustituir, omitir o agregar |
| Resumen de sesión | Duración, series hechas y previstas, récords, rendimiento (1 a 10) y nota |
| Plan | Ver, crear, editar, importar, activar y consultar versiones |
| Ejercicios | Catálogo, ejercicios propios y detalle con historial total y por rutina |
| Progreso | Peso corporal con promedio semanal e historial de sesiones |
| Ajustes | Perfil, avisos, exportar e importar |

El catálogo incluye ejercicios de calistenia (dominadas, fondos, flexiones, etc.). Se registran como cualquier otro: con peso corporal, lastre o asistencia, por repeticiones o por tiempo.

### Perfil

- El alta tiene cuatro pasos: sobre ti (nombre, apellido y fecha de nacimiento), cuerpo y objetivo (altura, peso y objetivo), entrenamiento (nivel, experiencia, días, minutos, equipamiento y otras actividades) y salud (lesiones y condiciones médicas).
- Solo la fecha de nacimiento es obligatoria. Con menos de 18 años no se puede seguir.
- No se guarda nada hasta terminar. Mientras no haya perfil, la app solo muestra el alta, también a quien ya la usaba; sus datos no cambian.
- El peso del alta se anota en el registro diario de hoy; no forma parte del perfil.
- Se edita desde Ajustes.
- Los gustos de alimentación y las alergias se piden en la fase 2.

### Registro diario

Rápido y opcional; cualquier campo puede quedar vacío:

- peso corporal;
- horas y calidad de sueño;
- energía, hambre y estrés (1 a 10);
- molestias.

Se abre desde Hoy, también sin plan activo. Se puede completar o corregir cualquier día pasado, no uno futuro. El peso es mayor que 0 y las horas de sueño van de 0 a 24. Guardar todo vacío borra el registro del día. Corregir un peso no cambia las sesiones ya hechas.

### Progreso

- Muestra el último promedio semanal de peso y su diferencia con la semana anterior que tenga datos. Las semanas van de lunes a domingo; una sin pesajes no se inventa ni cuenta como cero, y ahí se corta la línea.
- El gráfico de peso tiene periodos de 3 meses (por defecto), 1 año y todo.
- El historial lista las sesiones terminadas; al tocar una se abre su resumen, con sus series.
- El detalle de un ejercicio grafica, por sesión, el mejor peso, el 1RM estimado o el volumen, con los mismos filtros que su historial. Aparece con dos sesiones o más.

## 2. Cómo se registra la carga

La carga se anota como **total en kg**. Cada ejercicio tiene un tipo, que indica con qué se hace:

| Tipo | Ejemplo | Qué se anota |
|---|---|---|
| Barra | Press plano con barra | El total, con la barra incluida |
| Mancuernas | Press plano con mancuernas | El total: dos de 18 kg son 36 kg |
| Polea | Cruce de poleas | El total de los lingotes |
| Máquina | Press de pecho en máquina | El total |
| Peso corporal | Dominadas, fondos | Solo el lastre o la asistencia |
| Otro | Pesa rusa, disco | El total |
| Sin carga | Plancha | Nada, solo repeticiones o tiempo |

En peso corporal, la app suma el lastre o resta la asistencia al último peso corporal registrado. La serie guarda los dos datos, así que el historial no cambia si después cambia el peso corporal.

Cada serie admite además:

- repeticiones (totales o por lado), tiempo y distancia;
- RIR (incluye "más de 2") o RPE;
- tipo de serie y grupo de superserie;
- una aclaración, por ejemplo para indicar la variante usada.

Se puede indicar el **equipo** usado, con una etiqueta opcional como "Polea 2".

### Catálogo

Ejercicios elegidos de [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense), con nombres en español y un grupo muscular principal. Sin sus imágenes, cuyo origen no está claro.

- Vive en `data/catalogo.ts` con un número de versión; al subirlo, las instalaciones se actualizan sin tocar los ejercicios propios.
- Sus ids son fijos y legibles (`press-banca-barra`), porque el formato de importación los usa. Los ejercicios propios usan UUID.
- Eliminar un ejercicio propio solo lo archiva, para conservar planes e historial.

## 3. Reglas de negocio

Viven en la capa `core`.

| Tema | Regla |
|---|---|
| Comparación | Solo entre series con el mismo ejercicio, equipo y tipo. Las de calentamiento no cuentan |
| Referencia | Última sesión de la misma rutina. Un ejercicio sustituto usa su propio historial |
| Récords | Mejor peso y 1RM estimado (fórmula de Epley, hasta 12 repeticiones) por serie; mejor volumen por sesión. La primera vez fija las marcas, sin anunciar récord |
| Mejor peso | El peso final más alto, también con asistencia: 80 kg con 20 kg de asistencia son 60 kg |
| Volumen | Peso × repeticiones; las series por lado cuentan los dos |
| Sin peso corporal registrado | La serie no entra en récords de peso, volumen ni 1RM |
| Sugerencia de carga | Depende de la [progresión](#progresión) elegida |
| Esfuerzo | El RPE equivale a RIR = 10 − RPE. "Más de 2" cuenta como 3. Sin esfuerzo anotado no hay sugerencia por RIR |
| Ciclo | Semanas de lunes a domingo desde la semana de activación; al terminar, se repite |
| Descarga | La semana de descarga usa su propio porcentaje de series y RIR, y no sugiere subir la carga. Las series se redondean al entero más cercano, con un mínimo de 1 |
| Plan y realidad | Sustituir u omitir un ejercicio en una sesión no cambia el plan |
| Día sin registro | Se muestra como "sin datos", nunca como descanso ni como omisión |

### Progresión

No todos entrenan igual, así que la app solo sugiere subir la carga según la progresión elegida:

| Progresión | Cuándo sugiere | Cuánto |
|---|---|---|
| Sin sugerencias (por defecto) | Nunca; solo se ve la referencia anterior | — |
| Por repeticiones y RIR | Todas las series previstas, en el máximo del rango y con el RIR mínimo | Barra: 2,5 kg. Resto: solo avisa |
| Por repeticiones | Igual, sin mirar el esfuerzo | Igual |
| Aumento semanal | Una vez por semana, aunque falten series o repeticiones | Los kg que definió el usuario |

- Se elige en el plan, y cada ejercicio puede cambiarla.
- Los dropsets no cuentan como series previstas ni para evaluar el resultado.
- El aumento semanal se propone si la referencia es de una semana anterior; tras varias semanas sin entrenar, propone uno solo.
- Nunca se sugiere en descarga, en ejercicios sin carga ni sin una referencia anterior.
- El usuario puede aceptar, cambiar la cantidad o ignorar la sugerencia.

### Plan manual

- Se puede guardar un plan a medio armar con solo el nombre. Para activarlo necesita al menos una rutina y que ninguna esté vacía, y después ya no puede quedar incompleto.
- Se guarda todo junto con un botón; al salir con cambios, la app pregunta si se descartan.
- Versiones: si el plan se activó alguna vez, guardar un cambio de contenido crea una versión nueva. Antes, reemplaza la actual. Cambiar solo el nombre nunca crea versión.
- Hay un solo plan activo. El ciclo empieza en la semana de activación; editar el plan no lo reinicia, volver a activarlo sí.
- Eliminar un plan lo archiva y, si era el activo, lo desactiva.
- Cada rutina tiene un día obligatorio, y puede haber varias el mismo día.
- Cada rutina tiene una `clave` que no cambia al editar, para comparar sus sesiones entre versiones.
- Un ejercicio propio eliminado sigue visible en los planes que lo usan, pero no se puede elegir de nuevo.
- Las superseries no se definen en el plan; se marcan al registrar las series.

### Sesión

- Se empieza desde Hoy, con la rutina del día o cualquier otra del plan activo. Solo puede haber una en curso.
- Al empezar se copia lo previsto, con la descarga aplicada. Editar el plan no cambia las sesiones.
- El peso corporal se pide solo si la rutina usa ejercicios de peso corporal, y se puede omitir.
- Cada serie nueva llega con los datos de la anterior del mismo ejercicio, salvo la nota.
- Un ejercicio solo se puede sustituir, omitir o quitar mientras no tenga series. Solo se quitan los agregados.
- Calentamientos y dropsets no cuentan como series hechas. Las que exceden lo previsto se cuentan aparte.
- La referencia se muestra serie por serie, en el mismo orden; los calentamientos no ocupan lugar.
- La [sugerencia de carga](#progresión) se ve bajo el ejercicio. Al anotar una serie nueva, un botón pone los kg de la serie de la última vez más el aumento; se puede escribir otra cantidad o no tocarlo.
- Al pie se ve el tiempo total de la sesión, que no se pausa.
- Al anotar una serie nueva, en su lugar empieza el descanso: cuenta hacia atrás desde el mínimo previsto y vibra al cumplirse; sin descanso previsto, cuenta hacia arriba. Con la app en segundo plano avisa una [notificación](#avisos), si está activada.
- El descanso se guarda en la serie al cumplirse o al cerrarlo, sin pasar del objetivo. No se guarda si se anota otra serie o se termina la sesión sin cerrarlo.
- Cada ejercicio llega con el equipo de la última vez en la misma rutina o, si no hay, en cualquier otra. Un sustituto usa todo su historial.
- Sin ninguna serie no se puede terminar, solo descartar. Descartar borra la sesión con sus series.
- En el resumen se pueden corregir la duración y anotar rendimiento y nota.
- Los récords se anuncian solo en el resumen y se comparan con las sesiones que empezaron antes.
- El historial de un ejercicio se abre desde Ejercicios o tocando su nombre en la sesión; los propios se editan desde ahí.
- En ese historial, el equipo filtra marcas y sesiones; la rutina, solo las sesiones.

### Avisos

Notificaciones locales en Android, sin servidor. Vienen apagados y se activan en Ajustes; nunca se pide un permiso durante una sesión.

- **Fin del descanso:** solo con la app oculta o cerrada, con sonido y vibración. A la vista, solo vibra. Sin el permiso "Alarmas y recordatorios" puede llegar tarde.
- **Entrenamiento del día:** a una sola hora, los días con rutina en el plan activo. No llega por una rutina ya hecha ni con una sesión en curso.
- Los de entrenamiento se programan para los próximos 28 días y se renuevan al usar la app.
- Las preferencias se guardan en `ajuste`, así que entran en las copias.

## 4. Base de datos

SQLite, con fechas en formato ISO, identificadores UUID y migraciones numeradas.

| Tabla | Guarda |
|---|---|
| `perfil` | Datos del usuario |
| `ejercicio` | Catálogo y ejercicios propios, con su tipo |
| `equipo` | Etiquetas de máquinas o barras |
| `plan` | Plan y cuál está activo |
| `plan_version` | Cada versión de un plan, con su ciclo, descarga y progresión |
| `rutina` | Clave estable, nombre, día y orden |
| `ejercicio_planificado` | Series y rangos de repeticiones, RIR, descanso, tiempo y progresión, si cambia la del plan |
| `sesion` | Fecha, rutina, duración, rendimiento y nota |
| `sesion_ejercicio` | Copia de lo planificado, equipo usado y, si corresponde, qué ejercicio sustituye |
| `serie` | Carga en kg, peso corporal usado, repeticiones, tiempo, distancia, esfuerzo, tipo, descanso y aclaración |
| `registro_diario` | Peso, sueño, energía, hambre, estrés y molestias |
| `ajuste` | Preferencias de la app |

Cada serie se guarda al registrarla, no al terminar la sesión.

## 5. Importar un plan por copiar/pegar

1. La app genera un prompt con el perfil (sin nombre, apellido ni fecha de nacimiento: solo la edad), el catálogo y el formato pedido. Avisa si incluye datos de salud. Antes de copiarlo, un formulario muestra esos datos con el último peso anotado; lo que se cambie ahí vale solo para ese prompt.
2. El usuario lo lleva a su chat y pega la respuesta en la app.
3. La app extrae el JSON aunque venga con texto alrededor, lo valida y asocia los ejercicios al catálogo. Si alguno no coincide, el usuario lo resuelve.
4. Muestra una vista previa; el usuario acepta o rechaza.

Formato (versión 1):

```json
{
  "formato": "openfit.plan-entrenamiento",
  "version": 1,
  "nombre": "Torso-pierna 5 días",
  "progresion": { "tipo": "repeticiones-rir" },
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

Al leer la respuesta:

- Importar crea siempre un plan nuevo e inactivo; después se puede activar o editar.
- Si hay varios planes en el texto, vale el último.
- No se corrige ni descarta nada en silencio: se muestran todos los errores y se pueden copiar para el chat. Solo se admiten un número suelto como rango `[n, n]`, el día con tildes o mayúsculas y `null` en lo opcional.
- Cada ejercicio se asocia por id o por nombre exacto (sin tildes ni mayúsculas). Los demás los resuelve el usuario, eligiendo uno o creando uno propio, y sin eso no se puede aceptar.
- Rechazar no guarda el plan; los ejercicios propios ya creados se conservan.

`progresion` es opcional en el plan y en cada ejercicio, que puede cambiar la del plan. Sus tipos son `ninguna`, `repeticiones-rir`, `repeticiones` y `semanal`; este último lleva los kg, por ejemplo `{ "tipo": "semanal", "incrementoKg": 2.5 }`.

### Compartir un plan o una rutina

La pantalla de importar tiene dos pestañas: **Con IA** (lo de arriba) y **Compartir**.

- Se genera un código `PLAN-…` o `RUTINA-…` que se copia y se envía por cualquier chat. No hay servidor: el código lleva todo adentro (el mismo formato, comprimido) y una verificación contra cortes y errores, así que es largo.
- Lleva el nombre, tipo y grupo de los ejercicios propios que use. Quien lo recibe los resuelve como en la importación, con esos datos ya puestos.
- No incluye historial, pesos ni datos personales.
- Un código de rutina se agrega a un plan propio, con la progresión y el ciclo de ese plan, o crea un plan nuevo sin ciclo. En un plan ya activado, eso crea una versión nueva.
- Un plan incompleto no se puede compartir.

## 6. Exportar e importar datos

Un archivo JSON versionado con todos los datos, **sin API keys**. Importarlo reemplaza los datos actuales: la app pide confirmación y antes guarda una copia automática.

```json
{ "formato": "openfit.datos", "version": 1, "esquema": 7, "fecha": "2026-12-29T18:00:00.000Z", "tablas": {} }
```

- `tablas` lleva las filas de todas las tablas tal como están en SQLite, y `esquema` es la última migración.
- Se rechaza una copia de un esquema más nuevo. Una anterior se acepta y las columnas que le falten toman su valor por defecto; una migración que no sea solo agregar columnas o tablas tiene que convertirlas.
- El archivo se valida entero antes de tocar nada, y el reemplazo es una sola transacción: o se aplica todo o nada.
- Exportar abre el menú de compartir; en el navegador, descarga el archivo. Incluye datos de salud y la app lo avisa.
- La copia automática queda dentro de la app, solo la última, y se restaura desde Ajustes. Se pierde al desinstalar.

## 7. Orden de construcción

1. Proyecto base (lo crea el usuario); después, navegación y SQLite con migraciones.
2. Reglas de `core` con sus pruebas.
3. En tres partes: **3a** catálogo de ejercicios, **3b** plan manual y **3c** perfil.
4. En tres partes: **4a** registrar la sesión, **4b** referencia anterior y temporizador, y **4c** récords e historial por ejercicio. **Desde la 4a ya se puede usar para entrenar.**
5. En dos partes: **5a** registro diario y **5b** progreso, con los gráficos de peso corporal y de cada ejercicio.
6. Importar plan por copiar/pegar.
7. En tres partes: **7a** exportar e importar, **7b** avisos y **7c** sugerencias de carga.

Al crear el repositorio git hay que excluir la carpeta `privado/` en `.gitignore`.

## 8. Criterios de aceptación

- Un plan de 5 días con rangos, ejercicios por tiempo, ejercicios por lado y descarga se importa sin perder datos.
- Dos mancuernas de 18 kg se anotan como 36 kg.
- 80 kg de peso corporal con 20 kg de asistencia cuentan como 60 kg.
- Sustituir un ejercicio en una sesión no cambia el plan ni mezcla historiales.
- Con progresión por repeticiones y RIR, 3 × 12, RIR 2/2/1 y un objetivo de 8–12 con RIR 1–2, la app sugiere subir la carga.
- Con la misma progresión, 3 × 10, RIR 2/1/0 y un objetivo de 6–10 con RIR 2, no lo sugiere.
- Con 1 serie hecha de 3 previstas, no sugiere subir por repeticiones.
- Con aumento semanal, propone los kg definidos aunque falten series.
- Sin progresión elegida, no sugiere nada.
- Dos máquinas distintas no comparten récords.
- Si la app se cierra durante una sesión, no se pierde ninguna serie.

## 9. Pendientes

- Más adelante: tener en cuenta la escala de pesos de cada gimnasio (discos de 1,25, 2,5, 5 kg, etc.) al sugerir cargas, y permitir configurar los incrementos en Ajustes.