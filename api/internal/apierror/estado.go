package apierror

import (
	"errors"
	"strings"

	"github.com/go-sql-driver/mysql"
)

// ErrorNegocio representa un error de negocio lanzado por un procedimiento
// almacenado con SQLSTATE 45000. Su mensaje en español es seguro para el cliente.
type ErrorNegocio struct {
	Mensaje string
}

func (e *ErrorNegocio) Error() string {
	return e.Mensaje
}

// Traducir convierte un error de MySQL con SQLSTATE 45000 en ErrorNegocio.
// Cualquier otro error técnico se devuelve intacto para registrarlo y responder 500.
func Traducir(err error) error {
	if err == nil {
		return nil
	}
	var my *mysql.MySQLError
	if errors.As(err, &my) && string(my.SQLState[:]) == "45000" {
		return &ErrorNegocio{Mensaje: my.Message}
	}
	return err
}

var estados = map[string]int{
	"Usuario o contraseña incorrectos": 401,

	"Acción reservada a administradores":               403,
	"Este usuario no te ha autorizado como entrenador": 403,
	"La contraseña actual no es correcta":              403,
	"La debe aceptar el usuario invitado":              403,
	"La debe aceptar la otra persona":                  403,
	"La debe aceptar un administrador":                 403,
	"No puedes eliminar a este miembro":                403,
	"No puedes eliminar esta relación":                 403,
	"No puedes responder a esta petición":              403,
	"No se puede expulsar al creador del grupo":        403,
	"No se puede rebajar el rol del creador del grupo": 403,
	"No tienes permiso sobre este grupo":               403,
	"Solo el creador puede borrar el grupo":            403,
	"Solo puedes enviar peticiones en tu nombre":       403,
	"Solo un administrador puede borrar el grupo":      403,
	"Solo un administrador puede cambiar roles":        403,
	"Solo un administrador puede invitar":              403,

	"El entrenamiento no existe o no es tuyo":       404,
	"El entrenamiento no existe o no tienes acceso": 404,
	"El grupo no existe":                            404,
	"El usuario no existe":                          404,
	"Esa asignación no existe":                      404,
	"Esa relación no existe":                        404,
	"Ese usuario no es miembro del grupo":           404,
	"La plantilla no existe o no es tuya":           404,
	"No existe esa petición":                        404,
	"No tienes asignado ese entrenamiento":          404,

	"El email ya está registrado":                                             409,
	"El entrenamiento ya estaba asignado":                                     409,
	"El nombre de usuario ya existe":                                          409,
	"Esa disciplina ya existe":                                                409,
	"Ese ejercicio ya existe":                                                 409,
	"Ese entrenador ya está autorizado":                                       409,
	"Ese registro ya existe":                                                  409,
	"Ese usuario ya es miembro del grupo":                                     409,
	"Nombra antes otro administrador":                                         409,
	"Ya existe un grupo con ese nombre":                                       409,
	"Ya has registrado este entrenamiento":                                    409,
	"Ya hay una petición pendiente":                                           409,
	"Un entrenamiento asignado para hoy o días pasados no se puede modificar": 409,

	"Demasiados intentos fallidos hoy. Vuelve a intentarlo mañana": 429,
	"Otra operación estaba usando estos datos. Inténtalo de nuevo": 503,
}

// EstadoHTTP traduce el mensaje de SQLSTATE 45000 a su código HTTP correspondiente.
// Los mensajes no listados corresponden a validaciones de entrada (422).
func EstadoHTTP(mensaje string) int {
	if e, ok := estados[mensaje]; ok {
		return e
	}
	if strings.HasPrefix(mensaje, "Error interno") {
		return 500
	}
	return 422
}
