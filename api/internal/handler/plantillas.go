package handler

import (
	"database/sql"
	"encoding/json"

	"github.com/gofiber/fiber/v3"
)

type CrearPlantillaReq struct {
	Disciplina string          `json:"disciplina"`
	Titulo     string          `json:"titulo"`
	Notas      *string         `json:"notas"`
	Bloques    json.RawMessage `json:"bloques"`
}

// CrearPlantilla llama a sp_crear_plantilla (POST /plantillas · 201).
func (h *Handler) CrearPlantilla(c fiber.Ctx) error {
	var in CrearPlantillaReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	id, err := h.DB.Crear(c.Context(),
		"CALL sp_crear_plantilla(?, ?, ?, ?, ?, @id)",
		usuarioSesion(c), in.Disciplina, in.Titulo, in.Notas, textoJSON(in.Bloques),
	)
	if err != nil {
		return err
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"id": id})
}

type Plantilla struct {
	ID         int64   `json:"id"`
	Disciplina string  `json:"disciplina"`
	Titulo     string  `json:"titulo"`
	Notas      *string `json:"notas"`
	CreadoEn   string  `json:"creado_en"`
}

// VerMisPlantillas llama a sp_ver_mis_plantillas (GET /plantillas · 200).
func (h *Handler) VerMisPlantillas(c fiber.Ctx) error {
	lista := []Plantilla{}

	err := h.DB.Consultar(c.Context(),
		"CALL sp_ver_mis_plantillas(?)",
		[]any{usuarioSesion(c)},
		func(r *sql.Rows) error {
			var p Plantilla
			if err := r.Scan(&p.ID, &p.Disciplina, &p.Titulo, &p.Notas, &p.CreadoEn); err != nil {
				return err
			}
			lista = append(lista, p)
			return nil
		},
	)
	if err != nil {
		return err
	}
	return c.JSON(lista)
}

type CrearDesdePlantillaReq struct {
	FechaProgramada *string         `json:"fecha_programada"`
	Titulo          *string         `json:"titulo"`
	Notas           *string         `json:"notas"`
	Bloques         json.RawMessage `json:"bloques"`
}

// CrearDesdePlantilla llama a sp_crear_desde_plantilla (POST /plantillas/:id/entrenamientos · 201).
func (h *Handler) CrearDesdePlantilla(c fiber.Ctx) error {
	plantillaID, err := idParam(c, "id")
	if err != nil {
		return err
	}
	var in CrearDesdePlantillaReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	id, err := h.DB.Crear(c.Context(),
		"CALL sp_crear_desde_plantilla(?, ?, ?, ?, ?, ?, @id)",
		usuarioSesion(c), plantillaID, in.FechaProgramada, in.Titulo, in.Notas, textoJSON(in.Bloques),
	)
	if err != nil {
		return err
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"id": id})
}
