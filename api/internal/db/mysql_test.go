package db

import (
	"context"
	"database/sql"
	"errors"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/go-sql-driver/mysql"

	"planificador/api/internal/apierror"
)

func TestClientEjecutarYTraducirError(t *testing.T) {
	sqlDB, mock, err := sqlmock.New(sqlmock.QueryMatcherOption(sqlmock.QueryMatcherEqual))
	if err != nil {
		t.Fatalf("sqlmock.New: %v", err)
	}
	defer sqlDB.Close()

	client := NewClient(sqlDB)
	ctx := context.Background()

	mock.ExpectExec("CALL sp_borrar_grupo(?, ?)").
		WithArgs("ana", "Club A").
		WillReturnResult(sqlmock.NewResult(0, 1))

	if err := client.Ejecutar(ctx, "CALL sp_borrar_grupo(?, ?)", "ana", "Club A"); err != nil {
		t.Fatalf("Ejecutar falló: %v", err)
	}

	mock.ExpectExec("CALL sp_borrar_grupo(?, ?)").
		WithArgs("ana", "Otro").
		WillReturnError(&mysql.MySQLError{
			Number:   1644,
			SQLState: [5]byte{'4', '5', '0', '0', '0'},
			Message:  "Solo el creador puede borrar el grupo",
		})

	err = client.Ejecutar(ctx, "CALL sp_borrar_grupo(?, ?)", "ana", "Otro")
	var neg *apierror.ErrorNegocio
	if !errors.As(err, &neg) || neg.Mensaje != "Solo el creador puede borrar el grupo" {
		t.Fatalf("esperaba ErrorNegocio, obtuve %v", err)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatalf("expectativas no cumplidas: %v", err)
	}
}

func TestClientCrear(t *testing.T) {
	sqlDB, mock, err := sqlmock.New(sqlmock.QueryMatcherOption(sqlmock.QueryMatcherEqual))
	if err != nil {
		t.Fatalf("sqlmock.New: %v", err)
	}
	defer sqlDB.Close()

	client := NewClient(sqlDB)
	ctx := context.Background()

	mock.ExpectExec("CALL sp_crear_plantilla(?, ?, ?, ?, ?, @id)").
		WithArgs("ana", "carrera", "Rodaje", nil, `[{"series":[]}]`).
		WillReturnResult(sqlmock.NewResult(0, 1))
	mock.ExpectQuery("SELECT @id").
		WillReturnRows(sqlmock.NewRows([]string{"@id"}).AddRow(int64(42)))

	id, err := client.Crear(ctx, "CALL sp_crear_plantilla(?, ?, ?, ?, ?, @id)",
		"ana", "carrera", "Rodaje", nil, `[{"series":[]}]`)
	if err != nil {
		t.Fatalf("Crear falló: %v", err)
	}
	if id != 42 {
		t.Fatalf("esperaba id=42, obtuve %d", id)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatalf("expectativas no cumplidas: %v", err)
	}
}

func TestClientConsultarMultiplesResultados(t *testing.T) {
	sqlDB, mock, err := sqlmock.New(sqlmock.QueryMatcherOption(sqlmock.QueryMatcherEqual))
	if err != nil {
		t.Fatalf("sqlmock.New: %v", err)
	}
	defer sqlDB.Close()

	client := NewClient(sqlDB)
	ctx := context.Background()

	rs1 := sqlmock.NewRows([]string{"nombre_usuario"}).AddRow("coach1")
	rs2 := sqlmock.NewRows([]string{"nombre_usuario"}).AddRow("dep1").AddRow("dep2")
	mock.ExpectQuery("CALL sp_ver_mis_entrenadores_deportistas(?)").
		WithArgs("ana").
		WillReturnRows(rs1, rs2)

	var entrenadores, deportistas []string
	err = client.Consultar(ctx,
		"CALL sp_ver_mis_entrenadores_deportistas(?)",
		[]any{"ana"},
		func(r *sql.Rows) error {
			var u string
			if err := r.Scan(&u); err != nil {
				return err
			}
			entrenadores = append(entrenadores, u)
			return nil
		},
		func(r *sql.Rows) error {
			var u string
			if err := r.Scan(&u); err != nil {
				return err
			}
			deportistas = append(deportistas, u)
			return nil
		},
	)
	if err != nil {
		t.Fatalf("Consultar falló: %v", err)
	}
	if len(entrenadores) != 1 || entrenadores[0] != "coach1" || len(deportistas) != 2 {
		t.Fatalf("resultados inesperados: entrenadores=%v deportistas=%v", entrenadores, deportistas)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatalf("expectativas no cumplidas: %v", err)
	}
}
