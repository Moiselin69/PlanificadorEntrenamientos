package handler

import (
	"database/sql"

	"github.com/gofiber/fiber/v3"
)

type EnviarPeticionGrupoReq struct {
	NombreUsuario string  `json:"nombre_usuario"`
	Rol           *string `json:"rol"`
}

// EnviarPeticionGrupo llama a sp_enviar_peticion_grupo (POST /grupos/:grupo/peticiones · 201).
func (h *Handler) EnviarPeticionGrupo(c fiber.Ctx) error {
	grupo, err := ruta(c, "grupo")
	if err != nil {
		return err
	}
	var in EnviarPeticionGrupoReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_enviar_peticion_grupo(?, ?, ?, ?)",
		usuarioSesion(c), grupo, in.NombreUsuario, in.Rol,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusCreated)
}

type ResponderPeticionGrupoReq struct {
	Aceptar *bool `json:"aceptar"`
}

// ResponderPeticionGrupo llama a sp_responder_peticion_grupo (PUT /grupos/:grupo/peticiones/:usuario · 204).
func (h *Handler) ResponderPeticionGrupo(c fiber.Ctx) error {
	grupo, err := ruta(c, "grupo")
	if err != nil {
		return err
	}
	objetivo, err := ruta(c, "usuario")
	if err != nil {
		return err
	}
	var in ResponderPeticionGrupoReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_responder_peticion_grupo(?, ?, ?, ?)",
		usuarioSesion(c), grupo, objetivo, in.Aceptar,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

type EnviarPeticionEntrenadorReq struct {
	Deportista string `json:"deportista"`
	Entrenador string `json:"entrenador"`
}

// EnviarPeticionEntrenador llama a sp_enviar_peticion_entrenador (POST /entrenadores/peticiones · 201).
func (h *Handler) EnviarPeticionEntrenador(c fiber.Ctx) error {
	var in EnviarPeticionEntrenadorReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err := h.DB.Ejecutar(c.Context(),
		"CALL sp_enviar_peticion_entrenador(?, ?, ?)",
		usuarioSesion(c), in.Deportista, in.Entrenador,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusCreated)
}

type ResponderPeticionEntrenadorReq struct {
	Deportista string `json:"deportista"`
	Entrenador string `json:"entrenador"`
	Aceptar    *bool  `json:"aceptar"`
}

// ResponderPeticionEntrenador llama a sp_responder_peticion_entrenador (PUT /entrenadores/peticiones · 204).
func (h *Handler) ResponderPeticionEntrenador(c fiber.Ctx) error {
	var in ResponderPeticionEntrenadorReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err := h.DB.Ejecutar(c.Context(),
		"CALL sp_responder_peticion_entrenador(?, ?, ?, ?)",
		usuarioSesion(c), in.Deportista, in.Entrenador, in.Aceptar,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

type PeticionGrupo struct {
	NombreGrupo   string  `json:"nombre_grupo"`
	NombreUsuario string  `json:"nombre_usuario"`
	Tipo          string  `json:"tipo"`
	EnviadaPor    *string `json:"enviada_por"`
	Rol           string  `json:"rol"`
	CreadaEn      string  `json:"creada_en"`
}

type PeticionEntrenadorRecibida struct {
	NombreDeportista string `json:"nombre_deportista"`
	NombreEntrenador string `json:"nombre_entrenador"`
	EnviadaPor       string `json:"enviada_por"`
	CreadaEn         string `json:"creada_en"`
}

type PeticionesRecibidasResp struct {
	Grupos       []PeticionGrupo              `json:"grupos"`
	Entrenadores []PeticionEntrenadorRecibida `json:"entrenadores"`
}

// ListarPeticionesRecibidas llama a sp_listar_peticiones (GET /peticiones/recibidas · 200).
func (h *Handler) ListarPeticionesRecibidas(c fiber.Ctx) error {
	resp := PeticionesRecibidasResp{
		Grupos:       []PeticionGrupo{},
		Entrenadores: []PeticionEntrenadorRecibida{},
	}

	err := h.DB.Consultar(c.Context(),
		"CALL sp_listar_peticiones(?)",
		[]any{usuarioSesion(c)},
		func(r *sql.Rows) error {
			var p PeticionGrupo
			if err := r.Scan(&p.NombreGrupo, &p.NombreUsuario, &p.Tipo, &p.EnviadaPor, &p.Rol, &p.CreadaEn); err != nil {
				return err
			}
			resp.Grupos = append(resp.Grupos, p)
			return nil
		},
		func(r *sql.Rows) error {
			var p PeticionEntrenadorRecibida
			if err := r.Scan(&p.NombreDeportista, &p.NombreEntrenador, &p.EnviadaPor, &p.CreadaEn); err != nil {
				return err
			}
			resp.Entrenadores = append(resp.Entrenadores, p)
			return nil
		},
	)
	if err != nil {
		return err
	}
	return c.JSON(resp)
}

type PeticionEntrenadorEnviada struct {
	NombreDeportista string `json:"nombre_deportista"`
	NombreEntrenador string `json:"nombre_entrenador"`
	CreadaEn         string `json:"creada_en"`
}

type PeticionesEnviadasResp struct {
	Grupos       []PeticionGrupo             `json:"grupos"`
	Entrenadores []PeticionEntrenadorEnviada `json:"entrenadores"`
}

// ListarPeticionesEnviadas llama a sp_listar_peticiones_enviadas (GET /peticiones/enviadas · 200).
func (h *Handler) ListarPeticionesEnviadas(c fiber.Ctx) error {
	resp := PeticionesEnviadasResp{
		Grupos:       []PeticionGrupo{},
		Entrenadores: []PeticionEntrenadorEnviada{},
	}

	err := h.DB.Consultar(c.Context(),
		"CALL sp_listar_peticiones_enviadas(?)",
		[]any{usuarioSesion(c)},
		func(r *sql.Rows) error {
			var p PeticionGrupo
			if err := r.Scan(&p.NombreGrupo, &p.NombreUsuario, &p.Tipo, &p.EnviadaPor, &p.Rol, &p.CreadaEn); err != nil {
				return err
			}
			resp.Grupos = append(resp.Grupos, p)
			return nil
		},
		func(r *sql.Rows) error {
			var p PeticionEntrenadorEnviada
			if err := r.Scan(&p.NombreDeportista, &p.NombreEntrenador, &p.CreadaEn); err != nil {
				return err
			}
			resp.Entrenadores = append(resp.Entrenadores, p)
			return nil
		},
	)
	if err != nil {
		return err
	}
	return c.JSON(resp)
}
