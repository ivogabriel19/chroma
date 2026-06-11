# CALIDAD.md

Documento escrito por el equipo que describe las decisiones tomadas para asegurar la calidad de Chroma.

---

## Estrategia general

El enfoque que elegimos es **calidad en capas**: cada capa del stack tiene una herramienta de verificación apropiada, y ningún cambio llega a producción sin haber pasado por todas.

La jerarquía es:
1. **Lint** — el código tiene buen estilo y no tiene errores tipográficos antes de que alguien lo revise
2. **Tests unitarios** — la lógica de negocio pura (generación de paletas) funciona correctamente en aislamiento
3. **Tests E2E** — el flujo principal de la aplicación funciona de punta a punta en un navegador real
4. **Build** — la aplicación compila en producción antes de ser desplegada

La razón de esta jerarquía es que cada nivel es más caro que el anterior (en tiempo y dependencias). Hacer lint primero es rápido y elimina los errores obvios; hacer E2E al final es lento pero tiene más valor una vez que los pasos baratos ya pasaron.

El deploy a producción queda fuera del pipeline deliberadamente: Vercel tiene integración nativa con GitHub y maneja el deploy automáticamente al mergear a `main`. Lo que sí controlamos es que el PR no se pueda mergear sin que el CI esté en verde, mediante branch protection rules.

---

## Herramientas seleccionadas

### ESLint (lint)

Elegimos **ESLint 10** con `typescript-eslint` sobre alternativas como Biome o solo `tsc --noEmit` porque:
- ESLint es el estándar en el ecosistema JavaScript/TypeScript
- `typescript-eslint` agrega reglas que `tsc` no cubre (ej. detectar `any` explícito)
- Biome es una alternativa válida pero con ecosistema más joven y plugins limitados para Astro

Descartamos lintear archivos `.astro` directamente porque `eslint-plugin-astro` no es compatible con ESLint 10 en la versión disponible al momento del TP. El lint cubre todos los archivos `.ts` (API routes, lib), que es donde está la lógica de negocio.

### Vitest (tests unitarios)

Elegimos **Vitest** sobre Jest porque:
- Vitest usa la misma configuración de módulos que Vite/Astro (ESM nativo), sin adaptadores
- Jest requiere transformers para TypeScript y ESM; en proyectos Astro esto agrega fricción
- La API de Vitest es compatible con Jest, así que la curva de aprendizaje es casi nula

### Playwright (tests E2E)

Elegimos **Playwright** sobre Cypress porque:
- Playwright tiene soporte nativo para múltiples navegadores desde un solo runner
- La integración con el dev server de Astro via `webServer` en `playwright.config.ts` es directa
- Playwright está mejor preparado para aplicaciones SSR donde los redirects son del lado del servidor

### Sentry (error monitoring)

Elegimos **Sentry** porque tiene un SDK oficial para Astro (`@sentry/astro`) que integra tanto client-side como server-side con una sola configuración. El plan gratuito es suficiente para un proyecto educativo.

### GitHub Actions (CI/CD)

Elegimos **GitHub Actions** porque el repositorio ya está en GitHub y la integración es cero-configuración. Alternativas como CircleCI o Jenkins requieren infraestructura adicional que no tiene sentido para este proyecto.

---

## Tests desarrollados

### Tests unitarios (`src/lib/colors.test.ts`)

| Test | Función | Comportamiento validado |
|------|---------|------------------------|
| `hexToHsl('#ff0000')` | `hexToHsl` | Rojo puro convierte correctamente a HSL `{h:0, s:100, l:50}` |
| `hexToHsl('#ffffff')` | `hexToHsl` | Blanco convierte a saturación 0 y luminosidad 100 |
| `hexToHsl('#000000')` | `hexToHsl` | Negro convierte a luminosidad 0 |
| `hexToHsl('#00ff00')` | `hexToHsl` | Verde puro da hue 120 |
| `hexToHsl('#0000ff')` | `hexToHsl` | Azul puro da hue 240 |
| `hslToHex({h:0,s:100,l:50})` | `hslToHex` | HSL rojo produce `#ff0000` |
| `hslToHex({h:0,s:0,l:100})` | `hslToHex` | HSL blanco produce `#ffffff` |
| `hslToHex({h:0,s:0,l:0})` | `hslToHex` | HSL negro produce `#000000` |
| Round-trip idempotente | `hexToHsl` + `hslToHex` | La composición `hex→hsl→hex→hsl` es estable (el resultado de la segunda conversión es igual al de la primera) |
| `generatePalette` devuelve cantidad correcta | `generatePalette` | Con count=5, 3, 4 devuelve exactamente esa cantidad |
| Uso de baseHex | `generatePalette` | El primer color tiene el hue del hex provisto |
| Armonía complementaria | `generatePalette` | Los dos colores difieren exactamente 180° |
| Armonía triádica | `generatePalette` | Los tres colores están a 0°, 120°, 240° |
| Armonía monocromática | `generatePalette` | Todos los colores tienen el mismo hue |
| Armonía tetrádica | `generatePalette` | Los cuatro colores están a 0°, 90°, 180°, 270° |
| Armonía split-complementary | `generatePalette` | Los tres colores están a 0°, 150°, 210° |
| Armonía análoga | `generatePalette` | Los colores son adyacentes en pasos de 30° |
| Formato de salida | `generatePalette` | Cada color tiene hex válido (`#rrggbb`) y `name: null` |
| Saturación y luminosidad | `randomBaseColor` | s en [55,85], l en [40,60] en 50 iteraciones |
| Hue | `randomBaseColor` | h en [0, 360) en 20 iteraciones |

**Cobertura resultante:** 75.86% de líneas / 66.66% de ramas en `colors.ts`.

Las funciones `getColorName` y `enrichWithNames` no están cubiertas porque dependen de `fetch` a una API externa. Mockear `fetch` en tests unitarios es posible pero lo consideramos fuera del alcance del TP (ver sección de limitaciones).

### Tests E2E (`tests/e2e/auth.spec.ts`)

| Test | Flujo | Comportamiento validado |
|------|-------|------------------------|
| Redirección no autenticada | Acceder a `/dashboard` sin sesión | La app redirige a `/login` y muestra el formulario de login |
| Login completo | Completar formulario con credenciales válidas | Después del submit se redirige a `/dashboard` con el título "Mis paletas" |

---

## Casos de uso críticos

Priorizamos estos flujos porque son los que hacen funcionar la aplicación completa:

1. **Autenticación** — si el login falla, ningún usuario puede acceder. Es la puerta de entrada a todo.
2. **Generación de paletas** (`generatePalette`) — es el núcleo del producto. Un bug aquí afecta directamente lo que el usuario ve y guarda.
3. **Conversión de colores** (`hexToHsl` / `hslToHex`) — todas las armonías dependen de esta conversión. Un error de redondeo acumulado produciría colores incorrectos.

No priorizamos tests de la API de guardado (`POST /api/palettes/create`) porque requiere una base de datos real en CI y complica el setup sin agregar valor proporcional para este TP.

---

## Pipeline CI/CD

El workflow se define en [.github/workflows/ci.yml](.github/workflows/ci.yml).

### Jobs y su propósito

```
lint → test (unit+cobertura) ─┬─► build
                               │
                    e2e tests ─┘
```

**`lint`** (corre primero):
Ejecuta `npm run lint` sobre todos los archivos `.ts`. Si el lint falla, los jobs siguientes no corren. La razón: no tiene sentido ejecutar tests si el código tiene errores de estilo — el desarrollador tiene que corregir primero.

**`test`** (depende de lint):
Ejecuta `npm run test:coverage`. No necesita secretos de Supabase porque `colors.ts` es código puro. Corre en paralelo con `e2e` para no perder tiempo.

**`e2e`** (depende de lint, en paralelo con test):
Instala Chromium con `playwright install --with-deps chromium` (solo Chromium para mantener el tiempo de CI bajo), levanta el dev server con las credenciales de Supabase desde GitHub Secrets, y corre los tests E2E. Si `TEST_EMAIL` o `TEST_PASSWORD` no están definidos, el test de login se saltea automáticamente.

**`build`** (depende de test Y e2e):
Ejecuta `npm run build`. Solo corre si ambos pasos de testing pasan. Valida que la app compila en modo producción antes de que Vercel la despliegue.

**Deploy:**
Lo maneja Vercel automáticamente al recibir el push a `main`. La CI bloquea el merge si algo falla (mediante branch protection rules en GitHub), así que el deploy solo ocurre si todo pasó.

### Decisión de diseño: test y e2e en paralelo

Los tests unitarios y E2E son independientes entre sí, por eso corren en paralelo. Esto reduce el tiempo total del pipeline en ~50% respecto a corrерlos secuencialmente.

### Qué pasa si falla el lint

El pipeline se detiene. Los jobs `test`, `e2e` y `build` no corren. El PR no puede mergearse hasta que el lint pase. Esto es intencional: preferimos fallar rápido y barato.

---

## Cobertura de tests

Resultado de `npm run test:coverage`:

```
File       | % Stmts | % Branch | % Funcs | % Lines | Uncovered Lines
-----------|---------|----------|---------|---------|---------------------------
colors.ts  |   75.86 |    66.66 |   72.72 |   76.11 | 160-162, 179-180, 220, 235-255
```

Líneas no cubiertas:
- **160-162, 179-180**: variantes de luminosidad extra en armonías `splitComplementary` y `tetradic` cuando `count > 3/4` (paths de extras)
- **220**: el `default` case del switch en `generatePalette` (caería con un tipo de armonía inválido)
- **235-255**: funciones `getColorName` y `enrichWithNames` (dependen de fetch externo)

---

## Uso de IA

Usamos **Claude Code** (modelo claude-sonnet-4-6) como asistente durante el TP3.

**Qué generó la IA:**
- La estructura base de los tests unitarios en `colors.test.ts`
- El esqueleto del workflow `ci.yml`
- El borrador inicial de este documento

**Qué modificamos:**
- Dos tests fallaban inicialmente: el round-trip hex→hsl→hex tenía tolerancia insuficiente (rounding de ±2, no ±1), y el test de armonía análoga asumía orden numérico en hues pero no considera el wrap-around en 0°/360°. Corregimos ambos ajustando la lógica de los tests.
- Descubrimos incompatibilidad entre `eslint-plugin-astro` y ESLint 10; decidimos no lintear archivos `.astro` por ahora (ver limitaciones).

---

## Limitaciones y deuda técnica

**Lo que quedó sin cubrir:**

- **`getColorName` y `enrichWithNames`** — no están testeadas porque hacen `fetch` a TheColorAPI. Para cubrirlas habría que mockear `fetch` con `vi.stubGlobal('fetch', ...)`. Aceptamos este riesgo porque son funciones de enriquecimiento (si fallan, los colores se muestran con el hex como nombre en lugar del nombre real).

- **Rutas de API** (`/api/palettes/*`) — no tienen tests unitarios ni de integración. Para testearlas correctamente necesitaríamos un entorno Supabase de prueba aislado. Sería el siguiente paso natural.

- **Linting de archivos `.astro`** — `eslint-plugin-astro` en su versión actual no es compatible con ESLint 10. Los errores de parsing aparecían en archivos `.astro` con bloques `<script>` complejos. Decidimos excluir los `.astro` del lint en lugar de downgrader ESLint, que es el criterio de la comunidad.

- **Tests de la página `/dashboard/new`** — el generador de paletas tiene mucha lógica en `<script>` inline en el `.astro`. No se testea E2E porque hacerlo requeriría simular el teclado (Spacebar para generar) y verificar colores renderizados, lo que añade complejidad sin ser el flujo más crítico.

- **Cobertura de ramas** — el 66.66% de ramas queda por debajo del umbral de líneas. Las ramas no cubiertas son los paths de "extras" en las harmonías cuando se piden más colores que los roots base. Con más tiempo agregaríamos tests que pidan `count > 4` en cada harmonía.

**Riesgos aceptados conscientes:**

- Los E2E dependen de un usuario de prueba real en Supabase producción. Si ese usuario se borra, los tests E2E del login fallan en CI.
- El build en CI no tiene caché de `.astro/`, lo que hace el step algo lento. Se podría agregar `actions/cache` para acelerar.
