# OpenFit

> Aplicación móvil para registrar entrenamientos y alimentación, con la IA que cada usuario elija.

**Estado:** [fase 1 (entrenamiento)](docs/fase-1.md) terminada el 29/12/2026 y probada en Android. Sigue la fase 2 (alimentación).
**Nombre:** provisional, pendiente de comprobar su disponibilidad.
**Repositorio:** privado.

## Índice

1. [Qué es OpenFit](#1-qué-es-openfit)
2. [Funcionalidades](#2-funcionalidades)
3. [Flujos principales](#3-flujos-principales)
4. [Integración con IA](#4-integración-con-ia)
5. [Arquitectura](#5-arquitectura)
6. [Modelo de datos](#6-modelo-de-datos)
7. [Privacidad y salud](#7-privacidad-y-salud)
8. [Monetización](#8-monetización)
9. [Roadmap](#9-roadmap)
10. [Riesgos y decisiones pendientes](#10-riesgos-y-decisiones-pendientes)
11. [Fuentes](#11-fuentes)
12. [Desarrollo](#12-desarrollo)

## 1. Qué es OpenFit

### El problema

Llevar el entrenamiento y la alimentación dentro de un chat de IA, usándolo además como base de datos, es incómodo: la información queda mezclada con la conversación, cuesta comparar una sesión con la anterior y no hay una vista clara del plan activo.

### La propuesta

Una aplicación que organiza el perfil, el plan de entrenamiento, el plan de alimentación y el progreso, y que puede conectarse a una IA para generar y ajustar esos planes.

### Principios

- **Los datos son del usuario.** Se guardan en su dispositivo y, si quiere, en su propio Google Drive. No hay servidor propio.
- **La IA es opcional.** La app funciona completa con planes creados a mano.
- **El usuario tiene la última palabra.** Puede modificar cualquier plan, y la IA solo propone.
- **Gratis y sin molestar.** La publicidad nunca interrumpe un entrenamiento.

### Público y plataformas

Solo para mayores de 18 años. Primero para uso personal y de personas cercanas; la publicación se decide después. Android primero, iOS más adelante.

## 2. Funcionalidades

Describe el producto completo. Hoy está construido lo de la fase 1: perfil, entrenamiento, registro diario, progreso, avisos de descanso y entrenamiento, y copias de los datos. El resto llega según el [roadmap](#9-roadmap).

### 2.1 Perfil

Al comenzar, la app pide:

| Grupo | Datos |
|---|---|
| Personales | Nombre, apellido, fecha de nacimiento |
| Físicos | Peso, altura |
| Entrenamiento | Nivel de estado físico, experiencia, días y tiempo disponibles, equipamiento, otras actividades físicas |
| Objetivo | Ganar masa muscular, definir u otro |
| Alimentación | Alimentos que le gustan y que no |
| Salud (opcionales) | Alergias, lesiones y condiciones médicas |

Solo la fecha de nacimiento es obligatoria. El alta comprueba la edad y no continúa si es menor de 18 años. El perfil se puede editar en cualquier momento. Los datos de alimentación y las alergias se piden a partir de la fase 2.

### 2.2 Entrenamiento

- **Plan activo** visible desde el inicio.
- **Rutinas con días fijos** (por ejemplo, un pull-push-piernas de 5 días). Se puede hacer otra rutina o moverla si se faltó, sin perder el historial.
- **Registro por serie:**
  - peso y repeticiones;
  - esfuerzo (RPE o RIR);
  - tipo de serie (calentamiento, normal, dropset, superserie);
  - descanso, con temporizador;
  - tiempo y distancia, para cardio y ejercicios isométricos.
- **Carga en kg totales:** cada ejercicio indica su tipo (barra, mancuernas, polea, máquina o peso corporal) y se anota el total, con una aclaración opcional.
- **Equipo opcional:** se puede indicar qué máquina se usó; las comparaciones y los récords son por equipo.
- **Sustituciones:** cambiar u omitir un ejercicio en una sesión no modifica el plan.
- **Ciclo de progresión:** la app muestra la semana (incluida la de descarga). Según la progresión elegida (repeticiones con o sin RIR, aumento semanal o ninguna), sugiere subir la carga. El usuario decide si sube y cuánto.
- **Comparación** contra la última vez en esa misma rutina y contra el récord personal (mejor peso, volumen y 1RM estimado).
- **Detalle por ejercicio**, con su historial a lo largo del tiempo, en total y por rutina.
- **Catálogo de ejercicios** incluido (grupo muscular y equipamiento), con calistenia, más ejercicios propios. Sin imágenes.
- **Planes con versiones:** editar un plan ya activado crea una versión nueva y no cambia el historial.
- **Importar y compartir:** un plan se puede pedir a cualquier chat de IA por copiar/pegar; un plan o una rutina se comparten con un código, sin servidor.

### 2.3 Alimentación

*Fase 2.*

- **Día tipo con alternativas:** un día base con horarios y varias opciones por comida, equivalentes en calorías y macronutrientes.
- **Recetas** para las comidas del plan.
- **Registro:** marcar la comida como hecha, ajustar cantidades, reemplazarla o agregar alimentos fuera del plan.
- **Calorías, macronutrientes y micronutrientes** por comida y por día. La app los calcula a partir de una base de alimentos; la IA solo propone ingredientes y gramos.
- **Micronutrientes:** fibra, sodio, potasio, calcio, hierro, magnesio, zinc y vitaminas A, C, D y B12.

### 2.4 Progreso corporal

Registro diario, rápido y opcional: peso, horas y calidad de sueño, energía, hambre, estrés y molestias. El peso se muestra con gráfico de tendencia y promedio semanal, y el progreso incluye el historial de sesiones.

### 2.5 Avisos

Notificaciones locales, sin servidor:

- fin del descanso entre series;
- entrenamiento del día, a la hora que elija el usuario;
- comidas del plan (fase 2).

Vienen apagados y se activan en Ajustes.

### 2.6 Copias de los datos

Todos los datos se exportan a un archivo JSON, sin API keys. Importarlo reemplaza los actuales, previa confirmación y con una copia automática antes. El backup en Google Drive llega en la fase 4.

### 2.7 Idioma y unidades

Español, kilogramos y centímetros. Los textos se mantienen separados del código para poder traducir y agregar libras más adelante.

## 3. Flujos principales

**Primer uso**

1. Completar el perfil.
2. Crear el plan: a mano, por copiar/pegar o, desde la fase 3, con una API key.
3. Revisar y editar la propuesta.
4. Activar el plan.

**Sesión de entrenamiento**

1. La app muestra la rutina del día.
2. El usuario registra cada serie y ve al lado la referencia anterior.
3. El temporizador avisa el fin del descanso.
4. Al terminar, un resumen muestra el progreso y los récords.

**Día de alimentación** (fase 2)

1. La app muestra las comidas con sus horarios.
2. El usuario elige una alternativa y la marca, ajustando lo que haga falta.
3. Se actualizan los totales del día frente al objetivo.

**Revisión con IA** (fase 3)

1. El usuario pide un ajuste del plan.
2. La app arma un resumen del perfil, el plan activo y el progreso reciente.
3. La IA propone cambios.
4. El usuario los compara con el plan actual y los acepta o los rechaza.

## 4. Integración con IA

Hoy funciona copiar y pegar para el plan de entrenamiento. La conexión por API key es de la fase 3.

### Formas de conexión

| Forma | Cómo funciona | Para quién |
|---|---|---|
| API key propia | El usuario pega su clave de OpenAI o Google Gemini y usa la IA dentro de la app | Quien tiene o puede crear una API key |
| Copiar y pegar | La app genera un prompt, el usuario lo lleva a cualquier chat (ChatGPT, Claude, Gemini u otro) y pega la respuesta en la app | Cualquiera, sin API key |

Las suscripciones de chat no son lo mismo que una API key; ver [riesgos](#10-riesgos-y-decisiones-pendientes).

Para usar OpenAI dentro de la app, el usuario debe crear su propia API key. Se paga por uso, aparte de la suscripción de ChatGPT. Gemini queda, por ahora, **solo para uso personal**.

| Proveedor | API key en la app | Copiar/pegar |
|---|---|---|
| OpenAI | Sí (pago por uso) | Sí |
| Google Gemini | Sí, solo uso personal por ahora | Sí |
| Claude y otros | No en la primera versión | Sí |

### Qué hace la IA

- Genera el plan de entrenamiento y el de alimentación.
- Propone ajustes según el progreso.
- Permite chat libre con el perfil, los planes y los registros como contexto. El chat dentro de la app requiere API key; con copiar/pegar, la app exporta ese contexto para usarlo fuera.

### Reglas de diseño

- Una interfaz `AiProvider` con un adaptador para OpenAI, otro para Gemini y otro para copiar/pegar.
- La IA responde en **JSON con un esquema versionado**.
- La respuesta se valida y se muestra como **vista previa**. La IA puede mostrar un plan, pero nunca lo aplica por su cuenta: el usuario decide si lo acepta o lo rechaza.
- Ejercicios y alimentos se asocian al catálogo. Si no hay coincidencia, el usuario decide si crear uno nuevo o elegir uno existente, para no duplicar el historial.

## 5. Arquitectura

### Stack

**Angular 22 + Ionic 9 + Capacitor 9 + Tailwind CSS 4, con TypeScript.** Requiere Node.js 24.

- **Ionic** para los componentes móviles y la navegación; **Tailwind** para distribución, espaciado, textos y componentes propios. El interior de los componentes de Ionic se personaliza con sus variables CSS.
- No se cargan `normalize.css` ni `typography.css` de Ionic, para que no anulen las clases de Tailwind.
- El reinicio de Tailwind no se aplica a los componentes de Ionic (clases `md` e `ios`), para que conserven sus márgenes y bordes (`src/styles.css`).
- En Android hace falta un WebView con Chrome 111 o superior.

Se eligió por sobre Angular Native (en alpha), NativeScript (comunidad y plugins más limitados) y React Native (usa React en lugar de Angular). La contrapartida aceptada es que la interfaz corre en un WebView.

### Capas

Cada parte del código tiene una sola responsabilidad.

| Capa | Responsabilidad |
|---|---|
| `core` | Dominio en TypeScript puro: récords, comparaciones, cálculo nutricional |
| `data` | SQLite, repositorios y migraciones |
| `ai` | Proveedores, prompts y validación de respuestas |
| `features` | Pantallas: perfil, entrenamiento, alimentación, progreso, ajustes |
| `platform` | Notificaciones, archivos, portapapeles y botón atrás; más adelante, Google Drive, anuncios y compras |

**Ejemplo simplificado:** el usuario registra press banca, 82,5 kg × 8.

| Capa | Qué hace en ese momento |
|---|---|
| `features` | Recibe el dato del formulario y muestra "¡Nuevo récord!" |
| `core` | Calcula el 1RM estimado y decide si supera el récord anterior |
| `data` | Busca el récord anterior en SQLite y guarda la serie nueva |
| `platform` | Programa el aviso de fin del descanso |
| `ai` | No participa |

```ts
// core: solo la regla. No conoce Angular, SQLite ni el teléfono
export function calcular1RM(peso: number, reps: number): number {
  return peso * (1 + reps / 30); // fórmula de Epley
}

export function esRecord(nueva: Serie, mejor1RM: number): boolean {
  return calcular1RM(nueva.peso, nueva.reps) > mejor1RM;
}

// data: solo leer y guardar
export abstract class SeriesRepository {
  abstract mejor1RM(ejercicioId: string): Promise<number>;
  abstract guardar(serie: Serie): Promise<void>;
}

// features: la pantalla coordina a las demás capas
async registrar(serie: Serie) {
  const mejor = await this.series.mejor1RM(serie.ejercicioId);
  await this.series.guardar(serie);
  this.nuevoRecord.set(esRecord(serie, mejor));
}
```

Así, agregar un proveedor de IA no toca las pantallas, y las reglas de `core` se prueban sin abrir la app.

### Almacenamiento

- Base de datos SQLite local; la app funciona sin conexión (salvo la IA por API key y el backup en Drive).
- Backup en el Google Drive del usuario, más exportar e importar un archivo.
- Las API keys se guardan en el almacenamiento seguro del sistema y **quedan fuera** de backups, exportaciones y registros.

### Plugins

| Plugin | Para qué |
|---|---|
| [`@capacitor-community/sqlite`](https://github.com/capacitor-community/sqlite) | Base de datos (en el navegador, con `jeep-sqlite`) |
| `@capacitor/local-notifications` | Avisos |
| `@capacitor/filesystem` y `@capacitor/share` | Exportar los datos |
| `@capacitor/app` | Botón atrás y estado de la app |
| [`@capacitor-community/admob`](https://github.com/capacitor-community/admob) | Publicidad (previsto para la fase 5, sin instalar) |

## 6. Modelo de datos

Vista general. Las tablas de entrenamiento ya existen y se detallan en [docs/fase-1.md](docs/fase-1.md#4-base-de-datos); las de alimentación son un borrador para la fase 2.

```mermaid
erDiagram
    PERFIL ||--o{ PLAN_ENTRENAMIENTO : tiene
    PERFIL ||--o{ PLAN_ALIMENTACION : tiene
    PERFIL ||--o{ REGISTRO_DIARIO : registra

    PLAN_ENTRENAMIENTO ||--o{ RUTINA : contiene
    RUTINA ||--o{ EJERCICIO_PLANIFICADO : incluye
    EJERCICIO ||--o{ EJERCICIO_PLANIFICADO : "se planifica"
    RUTINA ||--o{ SESION : "se ejecuta"
    SESION ||--o{ SESION_EJERCICIO : contiene
    EJERCICIO ||--o{ SESION_EJERCICIO : "se realiza"
    EQUIPO |o--o{ SESION_EJERCICIO : "se usa en"
    SESION_EJERCICIO ||--o{ SERIE : contiene

    PLAN_ALIMENTACION ||--o{ COMIDA : define
    COMIDA ||--o{ ALTERNATIVA : ofrece
    ALTERNATIVA ||--o| RECETA : tiene
    ALTERNATIVA ||--|{ INGREDIENTE : lleva
    ALIMENTO ||--o{ INGREDIENTE : "se usa en"
    COMIDA ||--o{ REGISTRO_COMIDA : "se registra"
    REGISTRO_COMIDA ||--|{ ITEM_REGISTRADO : contiene
    ALIMENTO ||--o{ ITEM_REGISTRADO : "se consume"
```

**Regla clave:** los planes se versionan, y cada sesión y registro de comida guarda una copia de lo que estaba planificado. Así, editar un plan no altera el historial. Los alimentos consumidos fuera del plan se registran sin comida asociada.

## 7. Privacidad y salud

- **Qué se guarda:** perfil, planes, registros y estado diario, en el dispositivo y en el backup del usuario.
- **Qué se envía a la IA:** solo lo necesario para la tarea, y solo cuando el usuario la usa. El nombre y el apellido no se envían.
- **Datos de salud** (incluidos sueño, estrés y molestias del registro diario): son opcionales, y la app avisa antes de enviarlos a un proveedor de IA.
- **No es consejo médico.** Ante lesiones, enfermedades u otras condiciones de riesgo, la app recomienda consultar a un profesional.
- **Edad:** la app es solo para mayores de 18 años.
- **Responsabilidad:** el usuario es responsable de sus datos y de sus copias de seguridad. Cuando la app se publique necesitará igualmente una política de privacidad.

## 8. Monetización

Se activa al publicar la app:

- Un **banner discreto**, fuera de la sesión de entrenamiento.
- Un **pago único** para quitarlo.
- Los datos de salud no se usan para segmentar anuncios.

## 9. Roadmap

| Fase | Contenido | Estado |
|---|---|---|
| **1. Entrenamiento** (primera versión utilizable) | Perfil, catálogo, plan manual, importar plan por copiar/pegar, registro, comparación, récords, detalle por ejercicio, registro diario, ciclo y sugerencia de carga, avisos de descanso y entrenamiento, exportar/importar archivo | Terminada |
| **2. Alimentación** | Base de alimentos, plan con alternativas, recetas, registro, totales diarios, avisos de comidas, plan por copiar/pegar. Debe admitir alimentos crudos o cocidos, preparaciones de las que se come una parte y cantidades desconocidas, mostrando los totales incompletos como tales | Siguiente |
| **3. IA integrada** | API key de OpenAI y Gemini, ajustes según progreso, chat libre | Pendiente |
| **4. Backup en Drive** | Copia y restauración en Google Drive | Pendiente |
| **5. Publicación** | Banner, pago único, política de privacidad, declaraciones de Google Play, revisar si Gemini se mantiene | Pendiente |
| **6. iOS** | Adaptación y publicación | Pendiente |

Exportar e importar un archivo entra en la fase 1 para que los datos reales tengan copia desde el principio.

El diseño detallado de la primera fase está en [docs/fase-1.md](docs/fase-1.md).

## 10. Riesgos y decisiones pendientes

### Acceso a la IA

- **Suscripciones de Claude:** según la [cobertura de prensa](https://www.theregister.com/2026/02/20/anthropic_clarifies_ban_third_party_claude_access), no se pueden usar en apps de terceros. Falta confirmarlo en la documentación oficial de Anthropic.
- **Suscripciones de ChatGPT:** *Sign in with ChatGPT* permite usar el plan en apps participantes, pero está limitado a partners; hay un [formulario de interés](https://help.openai.com/en/articles/20001542).
- **Nivel gratuito de Gemini** ([términos](https://ai.google.dev/gemini-api/terms)):
  - exige ser mayor de 18;
  - Google usa lo enviado para mejorar sus productos, con posible revisión humana, y pide no enviar información personal o sensible;
  - no se permite en apps ofrecidas en el Espacio Económico Europeo, Suiza o Reino Unido;
  - prohíbe dar consejo médico y señala que la API es para desarrolladores con fines profesionales o de negocio, no para consumo.

  Por ahora Gemini se usa solo a nivel personal. Antes de publicar hay que revisar si OpenFit encaja en estos términos. La app debe advertir al usuario antes de usar una clave gratuita.

### Entrenamiento

- Más adelante: tener en cuenta la escala de pesos de cada gimnasio (discos de 1,25, 2,5, 5 kg, etc.) al sugerir cargas. Hoy, en barra se sugieren 2,5 kg y el aumento semanal usa los kg definidos en el plan. Con eso, permitir configurar los incrementos en Ajustes.

### Técnicos

- Comprobar con un prototipo, al empezar la fase 3, que las llamadas a las APIs funcionan desde el WebView (CORS y respuestas en streaming).
- Definir el permiso mínimo de Google Drive y si el backup se cifra con contraseña.
- Definir cómo se hace el pago único (no hay plugin elegido).

### Contenido

- **Base de alimentos:** elegir la fuente y revisar su licencia. USDA FoodData Central está en inglés (habría que traducir un subconjunto); Open Food Facts depende de aportes de la comunidad y tiene su propia licencia.
- **Catálogo de ejercicios:** selección propia a partir de [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense), sin imágenes.

### Marca

- Comprobar que "OpenFit" esté disponible como marca y en las tiendas.

## 11. Fuentes

Consultadas en diciembre de 2026; los términos y versiones pueden cambiar.

- [Términos adicionales de la API de Gemini](https://ai.google.dev/gemini-api/terms)
- [Precios de la API de Gemini](https://ai.google.dev/gemini-api/docs/pricing)
- [Sign in with ChatGPT, ayuda de OpenAI](https://help.openai.com/en/articles/20001542)
- [Restricción de suscripciones de Claude, The Register](https://www.theregister.com/2026/02/20/anthropic_clarifies_ban_third_party_claude_access)
- [Plugin de SQLite para Capacitor](https://github.com/capacitor-community/sqlite)
- [Plugin de AdMob para Capacitor](https://github.com/capacitor-community/admob)
- [Angular Native](https://github.com/coralogix/ng-native)

## 12. Desarrollo

Requiere Node.js 24 y, para Android, Android Studio. La app corre en Android 8 (API 26) o superior.

| Comando | Qué hace |
|---|---|
| `npm install` | Instala las dependencias |
| `npm start` | Abre la app en el navegador |
| `npm test` | Corre las pruebas |
| `npm run build:android` | Compila, sincroniza y abre Android Studio |
