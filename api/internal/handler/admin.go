package handler

import "github.com/gofiber/fiber/v3"

// AdminEliminarUsuario llama a sp_admin_eliminar_usuario (DELETE /admin/usuarios/:usuario · 204)
// e invalida todas las sesiones abiertas de la cuenta borrada.
func (h *Handler) AdminEliminarUsuario(c fiber.Ctx) error {
	objetivo, err := ruta(c, "usuario")
	if err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_admin_eliminar_usuario(?, ?)",
		usuarioSesion(c), objetivo,
	)
	if err != nil {
		return err
	}

	h.Sessions.RevocarUsuario(objetivo)
	return c.SendStatus(fiber.StatusNoContent)
}

type AdminCambiarPasswdReq struct {
	PasswdNueva string `json:"passwd_nueva"`
}

// AdminCambiarPasswd llama a sp_admin_cambiar_passwd (PUT /admin/usuarios/:usuario/passwd · 204)
// e invalida todas las sesiones abiertas de la cuenta modificada.
func (h *Handler) AdminCambiarPasswd(c fiber.Ctx) error {
	objetivo, err := ruta(c, "usuario")
	if err != nil {
		return err
	}
	var in AdminCambiarPasswdReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_admin_cambiar_passwd(?, ?, ?)",
		usuarioSesion(c), objetivo, in.PasswdNueva,
	)
	if err != nil {
		return err
	}

	h.Sessions.RevocarUsuario(objetivo)
	return c.SendStatus(fiber.StatusNoContent)
}

type AdminCrearEjercicioReq struct {
	Nombre string `json:"nombre"`
}

// AdminCrearEjercicio llama a sp_admin_crear_ejercicio (POST /admin/ejercicios · 201).
func (h *Handler) AdminCrearEjercicio(c fiber.Ctx) error {
	var in AdminCrearEjercicioReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err := h.DB.Ejecutar(c.Context(),
		"CALL sp_admin_crear_ejercicio(?, ?)",
		usuarioSesion(c), in.Nombre,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusCreated)
}

type AdminCrearDisciplinaReq struct {
	Nombre              string `json:"nombre"`
	PermiteDistancia    *bool  `json:"permite_distancia"`
	PermiteRepeticiones *bool  `json:"permite_repeticiones"`
	RequiereEjercicio   *bool  `json:"requiere_ejercicio"`
	PermitePeso         *bool  `json:"permite_peso"`
}

// AdminCrearDisciplina llama a sp_admin_crear_disciplina (POST /admin/disciplinas · 201).
func (h *Handler) AdminCrearDisciplina(c fiber.Ctx) error {
	var in AdminCrearDisciplinaReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err := h.DB.Ejecutar(c.Context(),
		"CALL sp_admin_crear_disciplina(?, ?, ?, ?, ?, ?)",
		usuarioSesion(c),
		in.Nombre,
		in.PermiteDistancia,
		in.PermiteRepeticiones,
		in.RequiereEjercicio,
		in.PermitePeso,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusCreated)
}
