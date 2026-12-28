package handler

import (
	"bytes"
	"encoding/json"
	"errors"
	"log"
	"net/url"
	"strconv"

	"github.com/gofiber/fiber/v3"

	"planificador/api/internal/apierror"
	"planificador/api/internal/auth"
	"planificador/api/internal/db"
	"planificador/api/internal/middleware"
)

// Handler agrupa las dependencias compartidas por todas las rutas HTTP.
type Handler struct {
	DB           *db.Client
	Sessions     *auth.Store
	CookieName   string
	CookieSecure bool
}

// ManejarError traduce errores de negocio (SQLSTATE 45000) y errores de Fiber a JSON.
// Cualquier otro error técnico se registra en el servidor y se responde 500 genérico.
func ManejarError(c fiber.Ctx, err error) error {
	var neg *apierror.ErrorNegocio
	if errors.As(err, &neg) {
		return c.Status(apierror.EstadoHTTP(neg.Mensaje)).JSON(fiber.Map{"error": neg.Mensaje})
	}
	var fe *fiber.Error
	if errors.As(err, &fe) {
		return c.Status(fe.Code).JSON(fiber.Map{"error": fe.Message})
	}
	log.Printf("error interno [%s %s]: %v", c.Method(), c.Path(), err)
	return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Error interno"})
}

// usuarioSesion devuelve siempre el nombre_usuario verificado por el middleware de sesión.
func usuarioSesion(c fiber.Ctx) string {
	return c.Locals(middleware.LocalUsuario).(string)
}

// ruta devuelve un parámetro de la URL ya decodificado ("Club%20A" -> "Club A").
// Permite nombres de grupo con espacios, acentos o barras codificadas (%2F).
func ruta(c fiber.Ctx, nombre string) (string, error) {
	v, err := url.PathUnescape(c.Params(nombre))
	if err != nil {
		return "", fiber.NewError(fiber.StatusBadRequest, "Parámetro de ruta no válido")
	}
	return v, nil
}

// idParam convierte un parámetro :id a int64 o responde 400 si no es un entero válido.
func idParam(c fiber.Ctx, nombre string) (int64, error) {
	id, err := strconv.ParseInt(c.Params(nombre), 10, 64)
	if err != nil {
		return 0, fiber.NewError(fiber.StatusBadRequest, "ID no válido")
	}
	return id, nil
}

// queryOpt devuelve nil si el parámetro de consulta está ausente o vacío, evitando
// enviar "" cuando MySQL espera NULL.
func queryOpt(c fiber.Ctx, nombre string) *string {
	v := c.Query(nombre)
	if v == "" {
		return nil
	}
	return &v
}

// textoJSON prepara p_bloques como texto JSON o nil si no se envió o es null.
func textoJSON(b json.RawMessage) any {
	trimmed := bytes.TrimSpace(b)
	if len(trimmed) == 0 || bytes.Equal(trimmed, []byte("null")) {
		return nil
	}
	return string(trimmed)
}

// rawJSONArray convierte el []byte de una columna JSON de MySQL en json.RawMessage,
// garantizando [] si viene vacío.
func rawJSONArray(b []byte) json.RawMessage {
	if len(b) == 0 {
		return json.RawMessage("[]")
	}
	cp := make([]byte, len(b))
	copy(cp, b)
	return json.RawMessage(cp)
}

// leerJSON decodifica el cuerpo JSON o devuelve 400 si está mal formado.
func leerJSON(c fiber.Ctx, dst any) error {
	if err := c.Bind().JSON(dst); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "JSON no válido")
	}
	return nil
}
