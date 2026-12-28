package middleware

import (
	"strings"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/limiter"

	"planificador/api/internal/auth"
)

const (
	LocalUsuario = "usuario"
	LocalSesion  = "sesion"
	LocalToken   = "token"
)

// ExtraerToken obtiene el token de sesión desde Authorization: Bearer <token>
// o, si no está presente, desde la cookie configurada.
func ExtraerToken(c fiber.Ctx, cookieName string) string {
	authHeader := strings.TrimSpace(c.Get(fiber.HeaderAuthorization))
	if len(authHeader) > 7 && strings.EqualFold(authHeader[:7], "Bearer ") {
		if token := strings.TrimSpace(authHeader[7:]); token != "" {
			return token
		}
	}
	if cookieName != "" {
		if token := strings.TrimSpace(c.Cookies(cookieName)); token != "" {
			return token
		}
	}
	return ""
}

// Sesion valida el token de sesión en el servidor e inyecta el nombre_usuario
// auténtico en c.Locals("usuario"). Rechaza con 401 cualquier petición sin sesión válida.
func Sesion(store *auth.Store, cookieName string) fiber.Handler {
	return func(c fiber.Ctx) error {
		token := ExtraerToken(c, cookieName)
		ses, ok := store.Validar(token)
		if !ok {
			return fiber.NewError(fiber.StatusUnauthorized, "Inicia sesión")
		}
		c.Locals(LocalUsuario, ses.Usuario)
		c.Locals(LocalSesion, ses)
		c.Locals(LocalToken, token)
		return c.Next()
	}
}

// LimiteAuth limita las peticiones por IP en las rutas públicas de registro y login.
func LimiteAuth(max int, ventana time.Duration) fiber.Handler {
	if max <= 0 || ventana <= 0 {
		return func(c fiber.Ctx) error {
			return c.Next()
		}
	}
	return limiter.New(limiter.Config{
		Max:        max,
		Expiration: ventana,
		LimitReached: func(c fiber.Ctx) error {
			return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
				"error": "Demasiadas peticiones. Inténtalo más tarde",
			})
		},
	})
}
