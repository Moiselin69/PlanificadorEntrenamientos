package apierror

import (
	"errors"
	"testing"

	"github.com/go-sql-driver/mysql"
)

func TestTraducir(t *testing.T) {
	if err := Traducir(nil); err != nil {
		t.Fatalf("esperaba nil, obtuve %v", err)
	}

	my45000 := &mysql.MySQLError{
		Number:   1644,
		SQLState: [5]byte{'4', '5', '0', '0', '0'},
		Message:  "El grupo no existe",
	}
	err := Traducir(my45000)
	var neg *ErrorNegocio
	if !errors.As(err, &neg) {
		t.Fatalf("esperaba ErrorNegocio, obtuve %T", err)
	}
	if neg.Mensaje != "El grupo no existe" {
		t.Fatalf("mensaje inesperado: %q", neg.Mensaje)
	}

	myOtro := &mysql.MySQLError{
		Number:   1045,
		SQLState: [5]byte{'2', '8', '0', '0', '0'},
		Message:  "Access denied",
	}
	if err := Traducir(myOtro); errors.As(err, &neg) {
		t.Fatalf("un SQLSTATE distinto de 45000 no debe convertirse en ErrorNegocio")
	}
}

func TestEstadoHTTP(t *testing.T) {
	casos := []struct {
		mensaje string
		espera  int
	}{
		{"Usuario o contraseña incorrectos", 401},
		{"Acción reservada a administradores", 403},
		{"Solo el creador puede borrar el grupo", 403},
		{"El entrenamiento no existe o no es tuyo", 404},
		{"El grupo no existe", 404},
		{"El email ya está registrado", 409},
		{"Un entrenamiento asignado para hoy o días pasados no se puede modificar", 409},
		{"Demasiados intentos fallidos hoy. Vuelve a intentarlo mañana", 429},
		{"Otra operación estaba usando estos datos. Inténtalo de nuevo", 503},
		{"Error interno de la base de datos (código 9999)", 500},
		{"La contraseña debe tener entre 8 y 128 caracteres", 422},
		{"Bloque 1, serie 2: tiene campos desconocidos", 422},
	}

	for _, tc := range casos {
		if got := EstadoHTTP(tc.mensaje); got != tc.espera {
			t.Errorf("EstadoHTTP(%q) = %d; esperaba %d", tc.mensaje, got, tc.espera)
		}
	}
}
