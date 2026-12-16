# Roadmap

Pendientes para llevar el proyecto (API + dashboard + infraestructura) a producción. Evaluación del 16 de diciembre de 2026: **8/10**.

| Área | Nota | Qué falta |
|---|---|---|
| Seguridad (auth, RBAC, errores) | 9/10 | Auditoría, 2FA para administradores, dependencias entre permisos |
| Arquitectura y código | 9/10 | Bug de `restore` en el SDK del front, tipo `ErrorResponse`, mensajes de validación en inglés |
| Tests | 7/10 | Backend cubierto; frontend en progreso |
| Operación y DevOps | 5/10 | CI/CD, HTTPS, logs con `traceId`, despliegue real |
| Funcionalidad de producto | 7/10 | Recuperar contraseña, verificación de email |

## Prioridad alta

- [ ] **CI con GitHub Actions**: `dotnet build` + `dotnet test` en la API; `pnpm lint` + tests + `vite build` en el dashboard. Proteger `main` para que no se pueda mergear con el pipeline en rojo.
- [ ] **HTTPS y despliegue en AWS**: ALB con certificado de ACM (regla `/api/*` hacia la API y por defecto hacia el dashboard), ECS o EC2, secretos en Secrets Manager.
- [ ] **Auditoría**: registrar quién creó, editó, bloqueó o eliminó usuarios, roles y permisos, y cuándo.

## Prioridad media

- [ ] **Dependencias entre permisos**: `users.manage` implica `users.read`; `roles.manage` implica `roles.read` y `permissions.read`; `uploads.delete` implica `uploads.read`. Agregarlas automáticamente al guardar un rol.
- [ ] **Endpoint de roles asignables** (`GET /api/roles/assignable`, con `users.manage`): devuelve solo los roles que el usuario puede asignar, sin exigir `roles.read`.
- [ ] **Recuperar contraseña** y **verificación de email**.
- [ ] **Logs con `traceId`**: activar `Logging:Console:IncludeScopes` o el formato JSON para encontrar en el log el `traceId` que recibe el cliente.
- [ ] **`VITE_SECRET_KEY`**: las variables `VITE_*` son públicas; reemplazar el cifrado de `useRecoilStorage` o dejar de llamarlo secreto.

## Prioridad baja

- [ ] **Super admin único**: si cambia `SUPERADMIN__EMAIL`, el seeder debe quitar el rol `SUPER_ADMIN` al usuario anterior.
- [ ] **SDK del front**: `Service.restore` envía la configuración como cuerpo; el tipo `ErrorResponse` no refleja `message` como objeto o arreglo ni `traceId`.
- [ ] **FluentValidation en español** (`ValidatorOptions.Global.LanguageManager.Culture`) y `traceId` en los errores de validación.
- [ ] **Uploads**: verificar la firma real de imágenes y videos (hoy solo la del PDF); valorar bloquear SVG.
- [ ] **2FA** para cuentas de administrador.
- [ ] **Redis** para la caché de permisos y el rate limit, solo si la API escala a varias instancias.
- [ ] **Pantalla "Estado del sistema"** en el dashboard con `system.read` (circuit breakers, versión, base de datos).
