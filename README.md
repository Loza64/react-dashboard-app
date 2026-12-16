# Admin Dashboard

Panel administrativo en React + TypeScript para gestionar usuarios, roles, permisos y preferencias visuales desde una interfaz SPA. El proyecto está construido alrededor de un SDK REST tipado, hooks reutilizables de React Query y un pipeline de calidad que bloquea el build y los commits cuando el código no cumple las reglas.

## En una mirada

| Área | Decisión |
| --- | --- |
| Runtime | React 18 + React DOM |
| Bundler | Vite 7 + SWC |
| Lenguaje | TypeScript 5 con `strict` habilitado |
| Routing | Generouted + React Router |
| Server state | TanStack React Query |
| Estado local | Recoil y Context API |
| HTTP | Axios detrás de un SDK propio |
| Validación | Zod + React Hook Form |
| UI | Componentes propios, Tailwind CSS y Lucide |
| Feedback | React Toastify |
| Calidad | ESLint, Prettier, Husky y lint-staged |
| Package manager | pnpm |

## Capacidades

- Inicio de sesión, registro, consulta de perfil y cierre de sesión.
- Access token solo en memoria y refresh token en una cookie `HttpOnly` gestionada por la API; la sesión se recupera al recargar la página.
- Renovación automática del access token ante respuestas `401`.
- Protección de rutas para usuarios autenticados y visitantes.
- Gestión CRUD de usuarios, roles y permisos.
- Búsqueda, paginación y consultas remotas mediante hooks genéricos.
- Control de acceso por rol y pantalla de acceso no autorizado.
- Tema claro/oscuro con detección de preferencia del sistema.
- Personalización de colores para ambos temas y persistencia local.
- Componentes reutilizables para tablas, formularios, modales, selects remotos, badges, toolbar y navegación.
- Validación de formularios de login y registro con mensajes en español.
- Manejo centralizado de errores HTTP, sesión expirada y permisos insuficientes.

## Arranque local

### Requisitos

- Node.js 26.13.1 (versión indicada en `.node-version`).
- pnpm habilitado.
- Un backend accesible desde el navegador con el contrato de autenticación y CRUD esperado.

### Instalación

```bash
pnpm install
```

### Variables de entorno

Crea un archivo `.env.local` en la raíz:

```dotenv
VITE_API_SERVICE=https://api.example.com
VITE_SECRET_KEY=valor-de-configuracion-local
```

`VITE_API_SERVICE` es el origen del backend. En desarrollo usa `http://localhost:3500` (la API corriendo en tu máquina); `localhost:5173` y `localhost:3500` son el mismo sitio, así que la cookie de sesión funciona. No uses `http://api-rbac.localhost` desde `localhost:5173`: son sitios distintos y el navegador no enviaría la cookie. `VITE_SECRET_KEY` se usa para cifrar datos persistidos por `useRecoilStorage`.

> Importante: cualquier variable `VITE_*` forma parte del bundle del navegador. `VITE_SECRET_KEY` no debe tratarse como un secreto criptográfico ni como una frontera de seguridad. La autorización real debe vivir en el backend; el cifrado local solo protege el estado frente a una lectura casual del storage.

### Scripts

| Comando | Uso |
| --- | --- |
| `pnpm dev` | Inicia Vite en modo desarrollo. |
| `pnpm build` | Ejecuta tipos, ESLint, Prettier y genera `dist`. |
| `pnpm preview` | Sirve localmente el build generado. |
| `pnpm lint` | Ejecuta type-check, ESLint sin warnings y Prettier check. |
| `pnpm lint:fix` | Corrige ESLint y formatea TypeScript. |
| `pnpm check-types` | Revisa los tipos de `src` y de `e2e` con `tsc --noemit`. |
| `pnpm test` | Ejecuta las pruebas unitarias y de componentes con Vitest. |
| `pnpm test:watch` | Vitest en modo observador, para desarrollar. |
| `pnpm test:coverage` | Pruebas con reporte de cobertura en `coverage/`. |
| `pnpm test:e2e` | Pruebas end-to-end con Playwright contra el stack de Docker. |
| `pnpm eslint` | Ejecuta ESLint con cache y `--max-warnings=0`. |
| `pnpm prettier:check` | Comprueba el formato sin modificar archivos. |
| `pnpm prettier:fix` | Aplica el formato Prettier. |

## Flujo de trabajo y commits

El flujo recomendado es deliberadamente explícito:

```bash
pnpm lint:fix
git add .
git commit -m "feat: update users table"
```

El hook `.husky/pre-commit` ejecuta:

```bash
pnpm lint-staged && pnpm check-types && pnpm test
```

- `lint-staged` aplica `eslint --fix` y `prettier --write` **solo a los archivos `.ts` y `.tsx` del commit** y vuelve a agregarlos al stage. Los archivos que no vas a commitear no se tocan.
- `check-types` corre `tsc --noemit` sobre todo el proyecto, porque un cambio en un archivo puede romper los tipos de otro.
- `test` corre las pruebas de Vitest (unos segundos). Las E2E no corren en el commit porque necesitan el stack levantado.

Si ESLint, Prettier, TypeScript o alguna prueba fallan, Git cancela el commit y deja visibles los errores.

El hook `.husky/commit-msg` valida el mensaje con [commitlint](https://commitlint.js.org) usando `commitlint.config.cjs`, que extiende Conventional Commits y agrega el tipo `update`. Formato: `tipo(scope opcional): descripción`. Tipos permitidos:

```text
feat, fix, update, docs, style, refactor, test, chore, build, ci, perf, revert
```

Ejemplos:

```text
feat: add role filters
fix(auth): handle expired refresh token
refactor(users): simplify user service
feat!: change roles payload
```

Además del tipo, commitlint revisa que la descripción no esté vacía, no termine en punto y no empiece con mayúscula, y que el encabezado no pase de 100 caracteres.

Los hooks son una ayuda local: se pueden saltar con `git commit --no-verify`. La garantía real debe estar en un pipeline de CI que ejecute `pnpm lint` y el build en cada push o pull request.

## Arquitectura

La aplicación separa transporte, estado remoto, sesión y presentación:

```mermaid
flowchart LR
    UI[Pages and Features] --> Hooks[Reusable Hooks]
    Hooks --> Query[TanStack Query]
    Hooks --> SDK[Typed REST SDK]
    SDK --> Axios[Axios Interceptors]
    Axios --> API[Backend API]
    Session[SessionProvider] --> SDK
    Theme[ThemeProvider] --> UI
    Query --> Cache[Query Cache]
```

### Composición de la aplicación

El punto de entrada es `src/main.tsx`. La composición principal queda así:

```text
RecoilRoot
└── QueryClientProvider
    └── ToastContainer
        └── ThemeProvider
            └── SessionProvider
                └── AppShell
                    └── Generated Routes
```

- `RecoilRoot` habilita el estado global.
- `QueryClientProvider` centraliza cache y consultas HTTP.
- `ThemeProvider` aplica tema y variables CSS.
- `SessionProvider` mantiene sesión, perfil y mutaciones de auth.
- `AppShell` renderiza el outlet y el selector global de tema.

### Estructura del código

```text
src/
├── api/                         # Servicios concretos de dominio
│   ├── index.ts                 # userService, roleService, permissionService
│   └── custom/UserService.ts    # login, signup, profile y logout
├── components/
│   ├── guards/                  # RequireAuth, RequireGuest, ProtectedRoute
│   └── ui/                      # Button, Table, Modal, forms, toolbar, etc.
├── config/
│   ├── dashboardMenu.ts         # Navegación del panel
│   └── queryClient.ts           # QueryClient y query keys
├── constants/                   # Estado persistente y constantes globales
├── context/                     # SessionContext y ThemeContext
├── enum/                        # Roles y rutas centralizadas
├── features/
│   ├── AppShell.tsx
│   ├── permissions/             # Listado y formulario de permisos
│   ├── roles/                   # Listado y formulario de roles
│   ├── settings/                # Configuración visual
│   └── users/                   # Listado y formulario de usuarios
├── hooks/
│   ├── core/                    # Hooks de queries, CRUD y storage
│   ├── useSession.ts
│   └── useTheme.ts
├── lib/                         # Utilidades de color y funciones comunes
├── models/
│   ├── app/                     # Menú, tema, sesión y media
│   └── entities/                # User, Role, Permissions
├── pages/                       # Rutas detectadas por Generouted
├── schemas/                     # Esquemas Zod de formularios
├── sdk/                         # Cliente REST genérico y contratos de respuesta
├── styles/                      # CSS global y variables de tema
├── types/                       # Declaraciones para Vite y Axios
└── utils/                       # Normalización de errores y helpers
```

## Routing y acceso

Las rutas se generan desde `src/pages`. Las rutas públicas y principales son:

| Ruta | Propósito |
| --- | --- |
| `/` | Entrada de la aplicación. |
| `/login` | Inicio de sesión para visitantes. |
| `/signup` | Registro de usuario. |
| `/dashboard` | Redirect al listado de usuarios. |
| `/dashboard/users` | Administración de usuarios. |
| `/dashboard/roles` | Administración de roles. |
| `/dashboard/permissions` | Administración de permisos. |
| `/dashboard/settings` | Tema y personalización visual. |
| `/unauthorized` | Respuesta para acceso no autorizado. |

Los guards se dividen por responsabilidad:

- `RequireAuth`: redirige a `/login` si no existe token.
- `RequireGuest`: impide que una sesión activa vuelva a login o registro.
- `ProtectedRoute`: valida si el rol actual aparece en la lista permitida.

`src/router.ts` es generado por Generouted. No debe editarse manualmente: cualquier cambio será sobrescrito por el generador.

## SDK REST

`src/sdk/core/Service.ts` expone una abstracción genérica para entidades que extienden `BaseEntity`:

```ts
findAll(params)              // GET collection
findById(params)             // GET collection/:id
findBy(params)               // GET custom path
create(params)               // POST collection
update(params)               // PUT collection/:id
delete(params)               // DELETE collection/:id
restore(params)              // PATCH collection/:id/restore
```

Los servicios concretos actuales son:

```ts
export const userService = new UserService()
export const roleService = new Service<Role>({ endpoint: 'roles' })
export const permissionService = new Service<Permissions>({
  endpoint: 'permissions',
})
```

`UserService` extiende el servicio base para añadir:

- `POST /auth/login`
- `POST /auth/signup`
- `GET /auth/profile`
- `POST /auth/logout`

### Interceptores Axios

`AxiosConfig` crea una instancia con timeout de 60 segundos y aplica:

- `Authorization: Bearer <token>` cuando existe access token.
- Eliminación de `Content-Type` para payloads `FormData` y boundary automático del navegador.
- Renovación concurrente controlada del token mediante una única `refreshPromise`.
- Tratamiento centralizado de `401` y `403`.
- Limpieza de tokens, cache de sesión y redirección a login cuando la sesión expira.

## Estado y fetching

### React Query

`src/config/queryClient.ts` define los defaults globales:

```ts
refetchOnWindowFocus: false
retry: false
staleTime: 5 minutos
gcTime: 30 minutos
```

Las claves compartidas son `session`, `users`, `roles` y `permissions`.

Los hooks genéricos evitan duplicar lógica:

- `useFindAll`: listado paginado con cache y parámetros serializados.
- `useInfiniteFindAll`: consultas paginadas con scroll infinito.
- `useCrud`: create, update, delete, restore y consultas puntuales por id/path.
- `useQueryParams`: sincroniza filtros permitidos con la URL.

Las mutaciones invalidan automáticamente la query key asociada después de una operación exitosa.

### Recoil y persistencia

`useRecoilStorage` combina Recoil, Zod y CryptoJS para persistir estado validado en `localStorage`. Actualmente se utiliza para el estado de búsqueda del dashboard.

El tema se persiste por separado mediante `ThemeProvider`:

- `theme`: modo `light` o `dark`.
- `theme-colors`: paletas personalizadas para ambos modos.

## Formularios y dominio

Los formularios usan React Hook Form y Zod:

- `schemas/auth.ts`: login y registro.
- `schemas/user.ts`: validación de usuarios.
- `schemas/role.ts`: validación de roles.
- `schemas/permission.ts`: validación de permisos.

Las entidades principales son:

```ts
User        // username, name, surname, email, blocked, role
Role        // active, permissions
Permissions // name, title
```

Todas se integran con el contrato base del SDK mediante `BaseEntity`.

## UI y tema

La UI vive principalmente en `src/components/ui` y `src/styles`.

- Tailwind CSS se usa para composición y estados locales.
- `src/styles/index.css` define variables y estilos globales.
- `ThemeProvider` aplica las variables al elemento raíz mediante `data-theme`.
- `ColorField` y `SettingsPage` permiten cambiar colores y restaurar paletas.
- Lucide proporciona iconos consistentes en navegación y acciones.
- `react-toastify` muestra feedback transversal de sesión y errores HTTP.

## Crear un nuevo módulo CRUD

1. Define la entidad en `src/models/entities` extendiendo `BaseEntity`.
2. Añade el servicio en `src/api/index.ts` o extiende `Service` para endpoints especiales.
3. Registra una query key en `src/config/queryClient.ts`.
4. Crea los esquemas Zod necesarios en `src/schemas`.
5. Implementa el listado y formulario bajo `src/features/<modulo>`.
6. Añade la página correspondiente bajo `src/pages/dashboard/<modulo>`.
7. Registra la ruta en `src/enum/routes..app.ts` y el menú en `src/config/dashboardMenu.ts`.
8. Reutiliza `useFindAll` para lectura y `useCrud` para mutaciones.
9. Ejecuta `pnpm lint:fix`, `pnpm lint` y `pnpm build` antes de preparar el commit.

No dupliques clientes Axios ni lógica de invalidación: la responsabilidad de transporte pertenece al SDK y la de cache a React Query.

## Contrato esperado del backend

El frontend asume:

- Respuestas de listado compatibles con `PaginationResponse<T>`.
- Respuestas de sesión con `token` y `data` (usuario autenticado); el refresh token llega en una cookie `HttpOnly`.
- Recursos `users`, `roles` y `permissions` con operaciones CRUD.
- Códigos HTTP `401` para sesión inválida y `403` para permisos insuficientes.
- Endpoint de refresh compatible con `/api/auth/refresh`.

Si el backend usa nombres o envoltorios diferentes, adapta los tipos del SDK o el servicio concreto, no los componentes de UI.

## Decisiones y límites conocidos

- El build exige type-check, ESLint sin warnings y formato Prettier antes de ejecutar Vite.
- El access token vive solo en memoria (`SdkSettings`) y el refresh token en una cookie `HttpOnly`, `Secure` y `SameSite=Strict` que JavaScript no puede leer. Al recargar la página, `SessionProvider` llama a `/api/auth/refresh` y la sesión continúa sin volver a iniciar sesión. Las renovaciones se serializan entre pestañas con la Web Locks API, para que dos pestañas no usen el mismo refresh token a la vez (la API lo interpretaría como un robo y cerraría la sesión).
- Como la cookie es `SameSite=Strict`, el dashboard y la API deben estar en el mismo sitio: en Docker la API se consume por el mismo origen (`/api`), y en desarrollo `localhost:5173` y `localhost:3500` cuentan como el mismo sitio.
- Las variables `VITE_*` son públicas en producción.
- `src/router.ts` es generado y queda excluido de ESLint para no romperse cuando Generouted regenere la cabecera.
- Los reintentos de React Query están desactivados globalmente; cada flujo debe decidir explícitamente si necesita reintentar.

## Pruebas

### Unitarias y de componentes (Vitest)

Vitest con jsdom, Testing Library y [MSW](https://mswjs.io) para simular la API sin levantarla. La configuración está en `vitest.config.ts` y el entorno común en `src/test/`:

| Archivo | Para qué |
| --- | --- |
| `src/test/setup.ts` | Matchers de jest-dom, servidor MSW y limpieza entre pruebas (token, caché de React Query) |
| `src/test/server.ts` | Servidor MSW; cada prueba registra sus respuestas con `server.use(...)`. Una petición sin respuesta registrada hace fallar la prueba. |
| `src/test/render.tsx` | `renderWithProviders`: React Query, router y una sesión simulada con el perfil y permisos que necesite la prueba |
| `src/test/factories.ts` | Constructores de permisos, roles, usuarios y perfiles (`profileWith([...permisos])`) |

Las pruebas viven junto al código que prueban (`*.test.ts` / `*.test.tsx`) y cubren:

- **Sesión y SDK**: Bearer en cada petición, refresh ante un 401 y reintento, un solo refresh para varias peticiones simultáneas, lock entre pestañas, cierre de sesión si el refresh falla, avisos de 403, endpoints de sesión sin refresh, recuperación de la sesión al recargar y logout que limpia token y caché.
- **Permisos y jerarquía**: menú filtrado, pantalla inicial según permisos, guards de rutas, botones y columnas según `*.manage`, candados por nivel, selectores ocultos sin permiso de lectura y payloads que no tocan lo que no se ve.
- **Formularios y validación**: esquemas de zod, rango de niveles, roles base y errores de la API mostrados en el formulario.

En las pruebas, Axios usa el adaptador `fetch` (en `setup.ts`) porque MSW intercepta `fetch`; los interceptores probados son los mismos que en el navegador. La variable `VITE_API_SERVICE` de las pruebas es `http://api.test`.

### End-to-end (Playwright)

Las pruebas de `e2e/` usan un Chromium real contra el stack de Docker (nginx, dashboard, API y Oracle) y comprueban lo que solo se ve en un navegador: la cookie `HttpOnly` del refresh token, que no haya tokens en el storage, que la sesión sobreviva a una recarga con rotación de la cookie, el logout y las vistas de un rol de solo lectura (que la prueba crea por la API y borra al terminar).

```powershell
pnpm exec playwright install chromium   # una sola vez
$env:E2E_PASSWORD = "<contraseña del super admin>"
pnpm test:e2e
```

| Variable | Por defecto |
| --- | --- |
| `E2E_BASE_URL` | `http://react-dashboard.localhost` |
| `E2E_USERNAME` | `superadmin` |
| `E2E_PASSWORD` | Sin valor: las pruebas se omiten si no se define |

El reporte HTML queda en `playwright-report/` (`pnpm exec playwright show-report`). Ante un fallo se guardan la traza y una captura en `test-results/`.

## Checklist antes de abrir un PR

```bash
pnpm lint:fix
pnpm lint
pnpm test
pnpm build
git diff --check
git add .
git commit -m "feat: describe the change"
```

Un commit solo puede crearse si los hooks de Husky y la validación del mensaje se completan correctamente.

## Docker

El dashboard se compila con Node y lo sirve un nginx sin privilegios en el puerto `8080` del contenedor. No publica puertos: se expone a través del nginx global de [docker-containers](https://github.com/Loza64/docker-containers) (`proxy/nginx`) como `http://react-dashboard.localhost`, por la red `proxy_network`.

```text
Navegador → react-dashboard.localhost/      → some-nginx → react-dashboard-app:8080   (archivos del dashboard)
Navegador → react-dashboard.localhost/api/  → some-nginx → net-api-rbac:3500          (llamadas a la API)
```

El dashboard llama a la API por **su mismo origen**. Así la cookie del refresh token, que es `SameSite=Strict`, viaja sin problemas, y no hace falta CORS. Requisito: el nginx global corriendo (crea `proxy_network`) con la API levantada.

```powershell
docker compose up -d --build
```

Las variables `VITE_*` se insertan en el JavaScript **al compilar**, no al arrancar el contenedor: si cambias `VITE_API_SERVICE` o `VITE_SECRET_KEY`, hay que reconstruir la imagen con `--build`. `compose.yaml` fija `VITE_API_SERVICE=http://react-dashboard.localhost` y toma `VITE_SECRET_KEY` del `.env`. Todo lo que empieza con `VITE_` termina visible en el navegador, así que no pongas ahí secretos reales.

La imagen compila con `vite build`, sin el lint de `pnpm build`; el lint y la revisión de tipos quedan para el desarrollo y la CI.
