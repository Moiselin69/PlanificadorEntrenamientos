# API del Planificador de Entrenamientos (Go + Fiber v3 + go-sql-driver/mysql)

API REST en Go construida exclusivamente sobre los procedimientos almacenados de la base de datos `planificador`, conectándose con la cuenta `planificador_app` definida en `permisos.sql`.

## Requisitos

- Go 1.24+ (probado con Go 1.27.5, Fiber v3.8 y `go-sql-driver/mysql` v1.11)
- MySQL 8.0.18+ inicializado con `instalar.sql`

## Configuración

Copia `.env.example` o exporta las variables de entorno necesarias (como mínimo `DB_PASSWORD`, la contraseña generada por `instalar.sql` para `'planificador_app'@'localhost'`):

```bash
export DB_PASSWORD="tu-clave-de-planificador_app"
export DB_ADDR="127.0.0.1:3306"
export API_ADDR=":3000"
export COOKIE_SECURE="false" # solo para desarrollo local sin HTTPS
```

Variables disponibles:

| Variable | Por defecto | Descripción |
|---|---|---|
| `DB_USER` | `planificador_app` | Usuario MySQL de la aplicación |
| `DB_PASSWORD` | *(obligatoria)* | Contraseña del usuario MySQL |
| `DB_NET` | `tcp` | Red del driver MySQL |
| `DB_ADDR` | `127.0.0.1:3306` | Dirección `host:puerto` de MySQL |
| `DB_NAME` | `planificador` | Nombre de la base de datos |
| `DB_TIMEZONE` | *(vacía)* | Zona horaria de la sesión MySQL (ej. `Europe/Madrid` o `+01:00`) |
| `DB_TLS` | *(vacía)* | Configuración TLS del driver (`true`, `preferred`, `skip-verify`) |
| `API_ADDR` | `:3000` | Dirección de escucha HTTP |
| `SESSION_TTL` | `24h` | Duración de las sesiones |
| `COOKIE_NAME` | `planificador_session` | Nombre de la cookie de sesión (`HttpOnly`) |
| `COOKIE_SECURE` | `true` | Marca la cookie como `Secure` (solo HTTPS) |
| `AUTH_RATE_LIMIT_MAX` | `20` | Peticiones máximas por IP en `/usuarios` y `/login` |
| `AUTH_RATE_LIMIT_WINDOW` | `1m` | Ventana de tiempo del límite por IP |
| `TRUSTED_PROXIES` | *(vacía)* | Lista de proxies de confianza separados por coma |

## Ejecución y pruebas

```bash
cd api
go run ./cmd/api
```

Ejecutar la batería de pruebas:

```bash
cd api
go test -v ./...
```

## Autenticación y seguridad

- `POST /login` devuelve un `token` y establece una cookie `HttpOnly` (`SameSite=Lax`). Las rutas protegidas aceptan tanto `Authorization: Bearer <token>` como la cookie.
- La sesión guarda siempre el `nombre_usuario` canónico devuelto por `sp_login_usuario`; `p_usuario` y `p_admin` salen siempre de la sesión, nunca del cuerpo ni de la URL.
- Cambiar la contraseña (`PUT /yo/passwd`, `PUT /admin/usuarios/:usuario/passwd`) o eliminar una cuenta (`DELETE /admin/usuarios/:usuario`) invalida inmediatamente todas las sesiones abiertas de ese usuario.
- `POST /usuarios` y `POST /login` tienen límite de peticiones por IP.
- Los errores SQLSTATE `45000` se devuelven en español con su código HTTP correspondiente (`401`, `403`, `404`, `409`, `422`, `429`, `503`); cualquier otro error técnico se registra en el servidor y devuelve `500 {"error":"Error interno"}`.

## Rutas y procedimientos

| Método y ruta | Procedimiento | Código OK |
|---|---|---|
| `GET /salud` | *(estado del servidor)* | 200 |
| `POST /usuarios` | `sp_registrar_usuario` | 201 |
| `POST /login` | `sp_login_usuario` | 200 |
| `POST /logout` | *(cierre de sesión)* | 204 |
| `GET /yo` | *(sesión actual)* | 200 |
| `PUT /yo/passwd` | `sp_cambiar_passwd` | 204 |
| `POST /grupos` | `sp_crear_grupo` | 201 |
| `GET /grupos` | `sp_ver_mis_grupos` | 200 |
| `DELETE /grupos/:grupo` | `sp_borrar_grupo` | 204 |
| `PUT /grupos/:grupo/miembros/:usuario/rol` | `sp_cambiar_rol` | 204 |
| `DELETE /grupos/:grupo/miembros/:usuario` | `sp_eliminar_miembro_grupo` | 204 |
| `POST /grupos/:grupo/peticiones` | `sp_enviar_peticion_grupo` | 201 |
| `PUT /grupos/:grupo/peticiones/:usuario` | `sp_responder_peticion_grupo` | 204 |
| `POST /entrenadores/peticiones` | `sp_enviar_peticion_entrenador` | 201 |
| `PUT /entrenadores/peticiones` | `sp_responder_peticion_entrenador` | 204 |
| `GET /peticiones/recibidas` | `sp_listar_peticiones` | 200 |
| `GET /peticiones/enviadas` | `sp_listar_peticiones_enviadas` | 200 |
| `GET /entrenadores` | `sp_ver_mis_entrenadores_deportistas` | 200 |
| `DELETE /entrenadores/:entrenador/deportistas/:deportista` | `sp_eliminar_entrenador` | 204 |
| `POST /entrenamientos` | `sp_crear_entrenamiento` | 201 |
| `GET /entrenamientos?desde=&hasta=` | `sp_ver_entrenamientos_creados` | 200 |
| `GET /entrenamientos/:id` | `sp_ver_detalle_entrenamiento` | 200 |
| `PATCH /entrenamientos/:id` | `sp_editar_entrenamiento` | 204 |
| `DELETE /entrenamientos/:id` | `sp_eliminar_entrenamiento` | 204 |
| `POST /entrenamientos/:id/asignaciones` | `sp_asignar_entrenamiento` | 201 |
| `DELETE /entrenamientos/:id/asignaciones?grupo=&usuario=` | `sp_desasignar_entrenamiento` | 204 |
| `GET /calendario?desde=&hasta=` | `sp_ver_entrenamientos_asignados` | 200 |
| `POST /entrenamientos/:id/registro` | `sp_registrar_entrenamiento_realizado` | 201 |
| `GET /entrenamientos/:id/registros` | `sp_ver_registros_entrenamiento` | 200 |
| `POST /plantillas` | `sp_crear_plantilla` | 201 |
| `GET /plantillas` | `sp_ver_mis_plantillas` | 200 |
| `POST /plantillas/:id/entrenamientos` | `sp_crear_desde_plantilla` | 201 |
| `GET /disciplinas` | `sp_listar_disciplinas` | 200 |
| `GET /ejercicios` | `sp_listar_ejercicios` | 200 |
| `DELETE /admin/usuarios/:usuario` | `sp_admin_eliminar_usuario` | 204 |
| `PUT /admin/usuarios/:usuario/passwd` | `sp_admin_cambiar_passwd` | 204 |
| `POST /admin/ejercicios` | `sp_admin_crear_ejercicio` | 201 |
| `POST /admin/disciplinas` | `sp_admin_crear_disciplina` | 201 |
