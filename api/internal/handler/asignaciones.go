package handler

import "github.com/gofiber/fiber/v3"

type AsignarEntrenamientoReq struct {
	Grupo        *string `json:"grupo"`
	Destinatario *string `json:"destinatario"`
}

// AsignarEntrenamiento llama a sp_asignar_entrenamiento (POST /entrenamientos/:id/asignaciones · 201).
func (h *Handler) AsignarEntrenamiento(c fiber.Ctx) error {
	id, err := idParam(c, "id")
	if err != nil {
		return err
	}
	var in AsignarEntrenamientoReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_asignar_entrenamiento(?, ?, ?, ?)",
		usuarioSesion(c), id, in.Grupo, in.Destinatario,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusCreated)
}

// DesasignarEntrenamiento llama a sp_desasignar_entrenamiento
// (DELETE /entrenamientos/:id/asignaciones?grupo=&usuario= · 204).
func (h *Handler) DesasignarEntrenamiento(c fiber.Ctx) error {
	id, err := idParam(c, "id")
	if err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_desasignar_entrenamiento(?, ?, ?, ?)",
		usuarioSesion(c), id, queryOpt(c, "grupo"), queryOpt(c, "usuario"),
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}
