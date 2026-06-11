# Chroma

Generador y coleccionador de paletas de color. Permite crear paletas usando distintas armonías cromáticas, guardarlas con nombre y tags, y explorar las paletas públicas de otros usuarios.

**URL de producción:** https://chroma-olive-eight.vercel.app

---

## Stack

- **Astro 6** (SSR, adaptador Vercel)
- **Supabase** (PostgreSQL + autenticación)
- **TypeScript** strict mode
- CSS plano con variables de diseño

---

## Desarrollo local

### Requisitos

- Node.js >= 22.12.0
- Cuenta de Supabase (gratuita)

### Setup

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Completar PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY

# Iniciar servidor de desarrollo
npm run dev
# → http://localhost:4321
```

### Variables de entorno

| Variable | Descripción | Requerida |
|---|---|---|
| `PUBLIC_SUPABASE_URL` | URL del proyecto Supabase | Sí |
| `PUBLIC_SUPABASE_ANON_KEY` | Clave anon de Supabase | Sí |
| `PUBLIC_SENTRY_DSN` | DSN de Sentry para error monitoring | No |
| `SENTRY_AUTH_TOKEN` | Token para subir source maps a Sentry | No |
| `TEST_EMAIL` | Email del usuario de prueba (tests E2E) | Solo tests |
| `TEST_PASSWORD` | Contraseña del usuario de prueba (tests E2E) | Solo tests |

---

## Comandos

| Comando | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo en `localhost:4321` |
| `npm run build` | Build de producción en `./dist/` |
| `npm run preview` | Preview del build de producción |
| `npm run lint` | Verificar estilo de código con ESLint |
| `npm run test` | Ejecutar tests unitarios |
| `npm run test:coverage` | Tests unitarios con reporte de cobertura |
| `npm run test:e2e` | Tests E2E con Playwright |

---

## Flujo de trabajo y convención de ramas

Todo cambio pasa por una rama y un Pull Request. **Nunca se hace push directo a `main` ni a `develop`.**

### Convención de nombres

| Tipo | Prefijo | Ejemplo |
|---|---|---|
| Nueva funcionalidad | `feature/` | `feature/exportar-paleta-png` |
| Corrección de bug | `fix/` | `fix/login-redirect-loop` |
| Documentación | `docs/` | `docs/actualizar-readme` |
| Infraestructura / CI | `ci/` | `ci/agregar-cache-npm` |
| Refactor | `refactor/` | `refactor/extraer-parse-cookies` |

### Proceso

1. Crear un **issue** describiendo el problema o la funcionalidad
2. Crear una rama con el prefijo correspondiente
3. Hacer commits con formato [Conventional Commits](https://www.conventionalcommits.org/)
4. Abrir un PR referenciando el issue (`closes #N`)
5. El otro integrante revisa y aprueba antes de mergear
6. El CI debe estar en verde antes de poder mergear

---

## Pipeline CI/CD

El pipeline corre automáticamente en cada push o PR a `main` o `develop`.

```
lint → test (unit) ─┬─► build
                    │
         e2e tests ─┘
```

El deploy a producción lo maneja Vercel automáticamente al mergear a `main`.

Ver [.github/workflows/ci.yml](.github/workflows/ci.yml) para la configuración completa.

---

## Calidad

Ver [CALIDAD.md](CALIDAD.md) para la estrategia de calidad, decisiones de testing y descripción detallada del pipeline.
