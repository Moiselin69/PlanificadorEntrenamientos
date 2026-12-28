package handler

import (
	"database/sql"
	"encoding/json"

	"github.com/gofiber/fiber/v3"
)

type CrearEntrenamientoReq struct {
	Disciplina      string          `json:"disciplina"`
	FechaProgramada *string         `json:"fecha_programada"`
	Titulo          *string         `json:"titulo"`
	Notas           *string         `json:"notas"`
	Bloques         json.RawMessage `json:"bloques"`
}

// CrearEntrenamiento llama a sp_crear_entrenamiento (POST /entrenamientos · 201).
func (h *Handler) CrearEntrenamiento(c fiber.Ctx) error {
	var in CrearEntrenamientoReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	id, err := h.DB.Crear(c.Context(),
		"CALL sp_crear_entrenamiento(?, ?, ?, ?, ?, ?, @id)",
		usuarioSesion(c), in.Disciplina, in.FechaProgramada, in.Titulo, in.Notas, textoJSON(in.Bloques),
	)
	if err != nil {
		return err
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"id": id})
}

type EditarEntrenamientoReq struct {
	Disciplina      *string         `json:"disciplina"`
	FechaProgramada *string         `json:"fecha_programada"`
	Titulo          *string         `json:"titulo"`
	Notas           *string         `json:"notas"`
	Bloques         json.RawMessage `json:"bloques"`
}

// EditarEntrenamiento llama a sp_editar_entrenamiento (PATCH /entrenamientos/:id · 204).
// Sirve también para plantillas.
func (h *Handler) EditarEntrenamiento(c fiber.Ctx) error {
	id, err := idParam(c, "id")
	if err != nil {
		return err
	}
	var in EditarEntrenamientoReq
	if err := leerJSON(c, &in); err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_editar_entrenamiento(?, ?, ?, ?, ?, ?, ?)",
		usuarioSesion(c), id, in.Disciplina, in.FechaProgramada, in.Titulo, in.Notas, textoJSON(in.Bloques),
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

// EliminarEntrenamiento llama a sp_eliminar_entrenamiento (DELETE /entrenamientos/:id · 204).
// Sirve también para plantillas.
func (h *Handler) EliminarEntrenamiento(c fiber.Ctx) error {
	id, err := idParam(c, "id")
	if err != nil {
		return err
	}

	err = h.DB.Ejecutar(c.Context(),
		"CALL sp_eliminar_entrenamiento(?, ?)",
		usuarioSesion(c), id,
	)
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

type DetalleSerie struct {
	Orden          int64    `json:"serie_orden"`
	Ejercicio      *string  `json:"ejercicio"`
	CantidadSeries int64    `json:"cantidad_series"`
	TipoTrabajo    string   `json:"tipo_trabajo"`
	ValorTrabajo   int64    `json:"valor_trabajo"`
	PesoKg         *float64 `json:"peso_kg"`
	TipoDescanso   string   `json:"tipo_descanso"`
	ValorDescanso  *int64   `json:"valor_descanso"`
	Notas          *string  `json:"serie_notas"`
}

type DetalleBloque struct {
	Orden   int64          `json:"bloque_orden"`
	Nombre  *string        `json:"bloque_nombre"`
	Vueltas int64          `json:"vueltas"`
	Series  []DetalleSerie `json:"series"`
}

type DetalleEntrenamiento struct {
	ID              int64           `json:"id"`
	FechaProgramada *string         `json:"fecha_programada"`
	EsPlantilla     bool            `json:"es_plantilla"`
	Disciplina      string          `json:"disciplina"`
	Titulo          *string         `json:"titulo"`
	Notas           *string         `json:"notas"`
	CreadoPor       *string         `json:"creado_por"`
	CreadoEn        string          `json:"creado_en"`
	Bloques         []DetalleBloque `json:"bloques"`
}

// VerDetalleEntrenamiento llama a sp_ver_detalle_entrenamiento (GET /entrenamientos/:id · 200)
// y agrupa las series por bloque. Sirve también para plantillas.
func (h *Handler) VerDetalleEntrenamiento(c fiber.Ctx) error {
	id, err := idParam(c, "id")
	if err != nil {
		return err
	}

	det := DetalleEntrenamiento{
		Bloques: []DetalleBloque{},
	}
	indicesBloque := make(map[int64]int)

	err = h.DB.Consultar(c.Context(),
		"CALL sp_ver_detalle_entrenamiento(?, ?)",
		[]any{usuarioSesion(c), id},
		func(r *sql.Rows) error {
			return r.Scan(
				&det.ID,
				&det.FechaProgramada,
				&det.EsPlantilla,
				&det.Disciplina,
				&det.Titulo,
				&det.Notas,
				&det.CreadoPor,
				&det.CreadoEn,
			)
		},
		func(r *sql.Rows) error {
			var (
				bloqueOrden  int64
				bloqueNombre *string
				vueltas      int64
				s            DetalleSerie
			)
			if err := r.Scan(
				&bloqueOrden,
				&bloqueNombre,
				&vueltas,
				&s.Orden,
				&s.Ejercicio,
				&s.CantidadSeries,
				&s.TipoTrabajo,
				&s.ValorTrabajo,
				&s.PesoKg,
				&s.TipoDescanso,
				&s.ValorDescanso,
				&s.Notas,
			); err != nil {
				return err
			}

			idx, existe := indicesBloque[bloqueOrden]
			if !existe {
				idx = len(det.Bloques)
				indicesBloque[bloqueOrden] = idx
				det.Bloques = append(det.Bloques, DetalleBloque{
					Orden:   bloqueOrden,
					Nombre:  bloqueNombre,
					Vueltas: vueltas,
					Series:  []DetalleSerie{},
				})
			}
			det.Bloques[idx].Series = append(det.Bloques[idx].Series, s)
			return nil
		},
	)
	if err != nil {
		return err
	}
	return c.JSON(det)
}

type EntrenamientoCreado struct {
	ID              int64           `json:"id"`
	FechaProgramada string          `json:"fecha_programada"`
	Disciplina      string          `json:"disciplina"`
	Titulo          *string         `json:"titulo"`
	Notas           *string         `json:"notas"`
	Grupos          json.RawMessage `json:"grupos"`
	Usuarios        json.RawMessage `json:"usuarios"`
}

// VerEntrenamientosCreados llama a sp_ver_entrenamientos_creados (GET /entrenamientos?desde=&hasta= · 200).
func (h *Handler) VerEntrenamientosCreados(c fiber.Ctx) error {
	lista := []EntrenamientoCreado{}

	err := h.DB.Consultar(c.Context(),
		"CALL sp_ver_entrenamientos_creados(?, ?, ?)",
		[]any{usuarioSesion(c), queryOpt(c, "desde"), queryOpt(c, "hasta")},
		func(r *sql.Rows) error {
			var (
				e        EntrenamientoCreado
				grupos   []byte
				usuarios []byte
			)
			if err := r.Scan(
				&e.ID,
				&e.FechaProgramada,
				&e.Disciplina,
				&e.Titulo,
				&e.Notas,
				&grupos,
				&usuarios,
			); err != nil {
				return err
			}
			e.Grupos = rawJSONArray(grupos)
			e.Usuarios = rawJSONArray(usuarios)
			lista = append(lista, e)
			return nil
		},
	)
	if err != nil {
		return err
	}
	return c.JSON(lista)
}
