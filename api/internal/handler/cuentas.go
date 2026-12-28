package handler

import (
	"database/sql"
	"time"

	"github.com/gofiber/fiber/v3"

	"planificador/api/internal/auth"
	"planificador/api/internal/middleware"
)

type RegistrarUsuarioReq struct {
	NombreUsuario   string  `json:"nombre_usuario"`
	Email           string  `json:"email"`
	NombreReal      *string `json:"nombre_real"`
	PrimerApellido  *string `json:"primer_apellido"`
	SegundoApellido *string `json:"segundo_apellido"`
	Passwd          string  `json:"passwd"`
}

// RegistrarUsuario llama a sp_registrar_usuario (POST /usuarios · pública · 201).
func (h *Handler) RegistrarUsuario(c fiber.Ctx) error {
	var in RegistrarUsuarioReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err := h.DB.Ejecutar(c.Context(),
		"CALL sp_registrar_usuario(?, ?, ?, ?, ?, ?)",
		in.NombreUsuario, in.Email, in.NombreReal, in.PrimerApellido, in.SegundoApellido, in.Passwd,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusCreated)
}

type LoginReq struct {
	Identificador string `json:"identificador"`
	Passwd        string `json:"passwd"`
}

type UsuarioLogin struct {
	NombreUsuario   string  `json:"nombre_usuario"`
	EmailUsuario    string  `json:"email_usuario"`
	NombreReal      *string `json:"nombre_real"`
	PrimerApellido  *string `json:"primer_apellido"`
	SegundoApellido *string `json:"segundo_apellido"`
	CreadoEn        string  `json:"creado_en"`
	EsAdmin         bool    `json:"es_admin"`
}

type LoginResp struct {
	Token    string       `json:"token"`
	ExpiraEn time.Time    `json:"expira_en"`
	Usuario  UsuarioLogin `json:"usuario"`
}

// Login llama a sp_login_usuario (POST /login · pública · 200) y abre sesión en el servidor.
func (h *Handler) Login(c fiber.Ctx) error {
	var in LoginReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	var u UsuarioLogin
	var encontrado bool
	err := h.DB.Consultar(c.Context(),
		"CALL sp_login_usuario(?, ?)",
		[]any{in.Identificador, in.Passwd},
		func(r *sql.Rows) error {
			encontrado = true
			return r.Scan(
				&u.NombreUsuario,
				&u.EmailUsuario,
				&u.NombreReal,
				&u.PrimerApellido,
				&u.SegundoApellido,
				&u.CreadoEn,
				&u.EsAdmin,
			)
		},
	)
	if err != nil {
		return err
	}
	if !encontrado {
		return fiber.NewError(fiber.StatusUnauthorized, "Usuario o contraseña incorrectos")
	}

	// Se guarda siempre el nombre_usuario devuelto por MySQL, nunca el identificador enviado.
	token, ses, err := h.Sessions.Crear(u.NombreUsuario, u.EsAdmin)
	if err != nil {
		return err
	}

	c.Cookie(&fiber.Cookie{
		Name:     h.CookieName,
		Value:    token,
		Path:     "/",
		Expires:  ses.ExpiraEn,
		HTTPOnly: true,
		Secure:   h.CookieSecure,
		SameSite: fiber.CookieSameSiteLaxMode,
	})

	return c.Status(fiber.StatusOK).JSON(LoginResp{
		Token:    token,
		ExpiraEn: ses.ExpiraEn,
		Usuario:  u,
	})
}

// Logout cierra la sesión actual en el servidor y limpia la cookie (POST /logout · 204).
func (h *Handler) Logout(c fiber.Ctx) error {
	if token, ok := c.Locals(middleware.LocalToken).(string); ok {
		h.Sessions.RevocarToken(token)
	}
	h.limpiarCookie(c)
	return c.SendStatus(fiber.StatusNoContent)
}

// Yo devuelve los datos de la sesión autenticada actual (GET /yo · 200).
func (h *Handler) Yo(c fiber.Ctx) error {
	ses := c.Locals(middleware.LocalSesion).(auth.Session)
	return c.JSON(ses)
}

type CambiarPasswdReq struct {
	PasswdActual string `json:"passwd_actual"`
	PasswdNueva  string `json:"passwd_nueva"`
}

// CambiarPasswd llama a sp_cambiar_passwd (PUT /yo/passwd · 204) e invalida todas las sesiones del usuario.
func (h *Handler) CambiarPasswd(c fiber.Ctx) error {
	var in CambiarPasswdReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}
	usuario := usuarioSesion(c)

	err := h.DB.Ejecutar(c.Context(),
		"CALL sp_cambiar_passwd(?, ?, ?)",
		usuario, in.PasswdActual, in.PasswdNueva,
	)
	if err != nil {
		return err
	}

	h.Sessions.RevocarUsuario(usuario)
	h.limpiarCookie(c)
	return c.SendStatus(fiber.StatusNoContent)
}

func (h *Handler) limpiarCookie(c fiber.Ctx) {
	c.Cookie(&fiber.Cookie{
		Name:     h.CookieName,
		Value:    "",
		Path:     "/",
		Expires:  time.Unix(0, 0).UTC(),
		MaxAge:   -1,
		HTTPOnly: true,
		Secure:   h.CookieSecure,
		SameSite: fiber.CookieSameSiteLaxMode,
	})
}
