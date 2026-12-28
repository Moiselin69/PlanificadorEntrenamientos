package handler

import (
	"database/sql"

	"github.com/gofiber/fiber/v3"
)

type RelacionPersona struct {
	NombreUsuario   string  `json:"nombre_usuario"`
	NombreReal      *string `json:"nombre_real"`
	PrimerApellido  *string `json:"primer_apellido"`
	SegundoApellido *string `json:"segundo_apellido"`
	Desde           string  `json:"desde"`
}

type EntrenadoresDeportistasResp struct {
	Entrenadores []RelacionPersona `json:"entrenadores"`
	Deportistas  []RelacionPersona `json:"deportistas"`
}

// VerMisEntrenadoresDeportistas llama a sp_ver_mis_entrenadores_deportistas (GET /entrenadores · 200).
func (h *Handler) VerMisEntrenadoresDeportistas(c fiber.Ctx) error {
	resp := EntrenadoresDeportistasResp{
		Entrenadores: []RelacionPersona{},
		Deportistas:  []RelacionPersona{},
	}

	leerPersona := func(destino *[]RelacionPersona) func(*sql.Rows) error {
		return func(r *sql.Rows) error {
			var p RelacionPersona
			if err := r.Scan(&p.NombreUsuario, &p.NombreReal, &p.PrimerApellido, &p.SegundoApellido, &p.Desde); err != nil {
				return err
			}
			*destino = append(*destino, p)
			return nil
		}
	}

	err := h.DB.Consultar(c.Context(),
		"CALL sp_ver_mis_entrenadores_deportistas(?)",
		[]any{usuarioSesion(c)},
		leerPersona(&resp.Entrenadores),
		leerPersona(&resp.Deportistas),
	)
	if err != nil {
		return err
	}
	return c.JSON(resp)
}

// EliminarEntrenador llama a sp_eliminar_entrenador (DELETE /entrenadores/:entrenador/deportistas/:deportista · 204).
func (h *Handler) EliminarEntrenador(c fiber.Ctx) error {
	entrenador, err := ruta(c, "entrenador")
	if err != nil {
		return err
	}
	deportista, err := ruta(c, "deportista")
	if err != nil {
		return err
	}

	// El orden de parámetros del procedimiento es (p_usuario, p_deportista, p_entrenador).
	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_eliminar_entrenador(?, ?, ?)",
		usuarioSesion(c), deportista, entrenador,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}
