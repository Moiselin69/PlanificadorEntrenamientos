package handler

import (
	"database/sql"

	"github.com/gofiber/fiber/v3"
)

type CrearGrupoReq struct {
	NombreGrupo string  `json:"nombre_grupo"`
	Descripcion *string `json:"descripcion"`
}

// CrearGrupo llama a sp_crear_grupo (POST /grupos · 201).
func (h *Handler) CrearGrupo(c fiber.Ctx) error {
	var in CrearGrupoReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err := h.DB.Ejecutar(c.Context(),
		"CALL sp_crear_grupo(?, ?, ?)",
		usuarioSesion(c), in.NombreGrupo, in.Descripcion,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusCreated)
}

type MiembroGrupo struct {
	Miembro         string  `json:"miembro"`
	NombreReal      *string `json:"nombre_real"`
	PrimerApellido  *string `json:"primer_apellido"`
	SegundoApellido *string `json:"segundo_apellido"`
	RolMiembro      string  `json:"rol_miembro"`
	EsCreador       bool    `json:"es_creador"`
	FechaAlta       string  `json:"fecha_alta"`
}

type Grupo struct {
	NombreGrupo string         `json:"nombre_grupo"`
	Descripcion *string        `json:"descripcion"`
	MiRol       string         `json:"mi_rol"`
	Miembros    []MiembroGrupo `json:"miembros"`
}

// VerMisGrupos llama a sp_ver_mis_grupos (GET /grupos · 200) y agrupa las filas por grupo.
func (h *Handler) VerMisGrupos(c fiber.Ctx) error {
	grupos := []Grupo{}
	indices := make(map[string]int)

	err := h.DB.Consultar(c.Context(),
		"CALL sp_ver_mis_grupos(?)",
		[]any{usuarioSesion(c)},
		func(r *sql.Rows) error {
			var (
				nombreGrupo string
				descripcion *string
				miRol       string
				m           MiembroGrupo
			)
			if err := r.Scan(
				&nombreGrupo,
				&descripcion,
				&miRol,
				&m.Miembro,
				&m.NombreReal,
				&m.PrimerApellido,
				&m.SegundoApellido,
				&m.RolMiembro,
				&m.EsCreador,
				&m.FechaAlta,
			); err != nil {
				return err
			}

			idx, existe := indices[nombreGrupo]
			if !existe {
				idx = len(grupos)
				indices[nombreGrupo] = idx
				grupos = append(grupos, Grupo{
					NombreGrupo: nombreGrupo,
					Descripcion: descripcion,
					MiRol:       miRol,
					Miembros:    []MiembroGrupo{},
				})
			}
			grupos[idx].Miembros = append(grupos[idx].Miembros, m)
			return nil
		},
	)
	if err != nil {
		return err
	}
	return c.JSON(grupos)
}

// BorrarGrupo llama a sp_borrar_grupo (DELETE /grupos/:grupo · 204).
func (h *Handler) BorrarGrupo(c fiber.Ctx) error {
	grupo, err := ruta(c, "grupo")
	if err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_borrar_grupo(?, ?)",
		usuarioSesion(c), grupo,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

type CambiarRolReq struct {
	Rol string `json:"rol"`
}

// CambiarRol llama a sp_cambiar_rol (PUT /grupos/:grupo/miembros/:usuario/rol · 204).
func (h *Handler) CambiarRol(c fiber.Ctx) error {
	grupo, err := ruta(c, "grupo")
	if err != nil {
		return err
	}
	miembro, err := ruta(c, "usuario")
	if err != nil {
		return err
	}

	var in CambiarRolReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_cambiar_rol(?, ?, ?, ?)",
		usuarioSesion(c), grupo, miembro, in.Rol,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

// EliminarMiembroGrupo llama a sp_eliminar_miembro_grupo (DELETE /grupos/:grupo/miembros/:usuario · 204).
func (h *Handler) EliminarMiembroGrupo(c fiber.Ctx) error {
	grupo, err := ruta(c, "grupo")
	if err != nil {
		return err
	}
	miembro, err := ruta(c, "usuario")
	if err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_eliminar_miembro_grupo(?, ?, ?)",
		usuarioSesion(c), grupo, miembro,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}
