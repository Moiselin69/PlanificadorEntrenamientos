package handler

import (
	"database/sql"

	"github.com/gofiber/fiber/v3"
)

type Disciplina struct {
	Nombre              string `json:"nombre"`
	PermiteDistancia    bool   `json:"permite_distancia"`
	PermiteRepeticiones bool   `json:"permite_repeticiones"`
	RequiereEjercicio   bool   `json:"requiere_ejercicio"`
	PermitePeso         bool   `json:"permite_peso"`
}

// ListarDisciplinas llama a sp_listar_disciplinas (GET /disciplinas · 200).
func (h *Handler) ListarDisciplinas(c fiber.Ctx) error {
	lista := []Disciplina{}

	err := h.DB.Consultar(c.Context(),
		"CALL sp_listar_disciplinas()",
		nil,
		func(r *sql.Rows) error {
			var d Disciplina
			if err := r.Scan(
				&d.Nombre,
				&d.PermiteDistancia,
				&d.PermiteRepeticiones,
				&d.RequiereEjercicio,
				&d.PermitePeso,
			); err != nil {
				return err
			}
			lista = append(lista, d)
			return nil
		},
	)
	if err != nil {
		return err
	}
	return c.JSON(lista)
}

type Ejercicio struct {
	Nombre string `json:"nombre"`
}

// ListarEjercicios llama a sp_listar_ejercicios (GET /ejercicios · 200).
func (h *Handler) ListarEjercicios(c fiber.Ctx) error {
	lista := []Ejercicio{}

	err := h.DB.Consultar(c.Context(),
		"CALL sp_listar_ejercicios()",
		nil,
		func(r *sql.Rows) error {
			var e Ejercicio
			if err := r.Scan(&e.Nombre); err != nil {
				return err
			}
			lista = append(lista, e)
			return nil
		},
	)
	if err != nil {
		return err
	}
	return c.JSON(lista)
}
