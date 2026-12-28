package server

import (
	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/gofiber/fiber/v3/middleware/recover"

	"planificador/api/internal/auth"
	"planificador/api/internal/config"
	"planificador/api/internal/db"
	"planificador/api/internal/handler"
	"planificador/api/internal/middleware"
)

// Options controla opciones opcionales del servidor (útiles en tests).
type Options struct {
	DisableLogger bool
}

// New construye y configura la aplicación Fiber v3 con todas las rutas de la API.
func New(cfg config.Config, dbClient *db.Client, sessions *auth.Store, opts ...Options) *fiber.App {
	var opt Options
	if len(opts) > 0 {
		opt = opts[0]
	}

	fiberCfg := fiber.Config{
		ErrorHandler: handler.ManejarError,
		// No activar UnescapePath: nombres de grupo con "/" codificados (%2F) romperían el enrutado.
		UnescapePath: false,
	}
	if len(cfg.TrustedProxies) > 0 {
		fiberCfg.TrustProxy = true
		fiberCfg.TrustProxyConfig = fiber.TrustProxyConfig{
			Proxies: cfg.TrustedProxies,
		}
	}

	app := fiber.New(fiberCfg)

	app.Use(recover.New())
	if !opt.DisableLogger {
		// El logger nunca registra cuerpos ni cabeceras sensibles (Authorization / Cookie).
		app.Use(logger.New(logger.Config{
			Format: "${time} | ${status} | ${latency} | ${ip} | ${method} ${path}\n",
		}))
	}

	h := &handler.Handler{
		DB:           dbClient,
		Sessions:     sessions,
		CookieName:   cfg.CookieName,
		CookieSecure: cfg.CookieSecure,
	}

	// Ruta de estado del servicio
	app.Get("/salud", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"estado": "ok"})
	})

	// Rutas públicas con límite de peticiones por IP
	limiteAuth := middleware.LimiteAuth(cfg.AuthRateLimitMax, cfg.AuthRateLimitWindow)
	app.Post("/usuarios", limiteAuth, h.RegistrarUsuario)
	app.Post("/login", limiteAuth, h.Login)

	// A partir de aquí, todas las rutas requieren sesión válida
	app.Use(middleware.Sesion(sessions, cfg.CookieName))

	// Sesión y cuenta propia
	app.Post("/logout", h.Logout)
	app.Get("/yo", h.Yo)
	app.Put("/yo/passwd", h.CambiarPasswd)

	// Grupos
	app.Post("/grupos", h.CrearGrupo)
	app.Get("/grupos", h.VerMisGrupos)
	app.Delete("/grupos/:grupo", h.BorrarGrupo)
	app.Put("/grupos/:grupo/miembros/:usuario/rol", h.CambiarRol)
	app.Delete("/grupos/:grupo/miembros/:usuario", h.EliminarMiembroGrupo)

	// Peticiones de grupo y de entrenador
	app.Post("/grupos/:grupo/peticiones", h.EnviarPeticionGrupo)
	app.Put("/grupos/:grupo/peticiones/:usuario", h.ResponderPeticionGrupo)
	app.Post("/entrenadores/peticiones", h.EnviarPeticionEntrenador)
	app.Put("/entrenadores/peticiones", h.ResponderPeticionEntrenador)
	app.Get("/peticiones/recibidas", h.ListarPeticionesRecibidas)
	app.Get("/peticiones/enviadas", h.ListarPeticionesEnviadas)

	// Entrenadores y deportistas
	app.Get("/entrenadores", h.VerMisEntrenadoresDeportistas)
	app.Delete("/entrenadores/:entrenador/deportistas/:deportista", h.EliminarEntrenador)

	// Entrenamientos (editar, eliminar y detalle sirven también para plantillas)
	app.Post("/entrenamientos", h.CrearEntrenamiento)
	app.Get("/entrenamientos", h.VerEntrenamientosCreados)
	app.Get("/entrenamientos/:id", h.VerDetalleEntrenamiento)
	app.Patch("/entrenamientos/:id", h.EditarEntrenamiento)
	app.Delete("/entrenamientos/:id", h.EliminarEntrenamiento)

	// Asignaciones
	app.Post("/entrenamientos/:id/asignaciones", h.AsignarEntrenamiento)
	app.Delete("/entrenamientos/:id/asignaciones", h.DesasignarEntrenamiento)

	// Calendario y registro de lo realizado
	app.Get("/calendario", h.VerEntrenamientosAsignados)
	app.Post("/entrenamientos/:id/registro", h.RegistrarEntrenamientoRealizado)
	app.Get("/entrenamientos/:id/registros", h.VerRegistrosEntrenamiento)

	// Plantillas
	app.Post("/plantillas", h.CrearPlantilla)
	app.Get("/plantillas", h.VerMisPlantillas)
	app.Post("/plantillas/:id/entrenamientos", h.CrearDesdePlantilla)

	// Catálogos
	app.Get("/disciplinas", h.ListarDisciplinas)
	app.Get("/ejercicios", h.ListarEjercicios)

	// Administración de la aplicación
	app.Delete("/admin/usuarios/:usuario", h.AdminEliminarUsuario)
	app.Put("/admin/usuarios/:usuario/passwd", h.AdminCambiarPasswd)
	app.Post("/admin/ejercicios", h.AdminCrearEjercicio)
	app.Post("/admin/disciplinas", h.AdminCrearDisciplina)

	return app
}
