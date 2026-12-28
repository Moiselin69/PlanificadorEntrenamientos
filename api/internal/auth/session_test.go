package auth

import (
	"testing"
	"time"
)

func TestStoreCicloDeVidaYRevocacion(t *testing.T) {
	ahora := time.Date(2026, 12, 28, 10, 0, 0, 0, time.UTC)
	store := NewStore(time.Hour)
	store.now = func() time.Time { return ahora }

	tok1, ses1, err := store.Crear("Ana", false)
	if err != nil {
		t.Fatalf("Crear falló: %v", err)
	}
	if ses1.Usuario != "Ana" || ses1.EsAdmin {
		t.Fatalf("sesión inesperada: %+v", ses1)
	}

	tok2, _, err := store.Crear("Ana", false)
	if err != nil {
		t.Fatalf("Crear 2 falló: %v", err)
	}
	tokOtro, _, err := store.Crear("Luis", true)
	if err != nil {
		t.Fatalf("Crear Luis falló: %v", err)
	}

	if got, ok := store.Validar(tok1); !ok || got.Usuario != "Ana" {
		t.Fatalf("esperaba sesión válida para tok1, obtuve %+v (%v)", got, ok)
	}

	// Revocar por usuario sin distinguir mayúsculas cierra todas sus sesiones pero no las de otros
	store.RevocarUsuario("ANA")
	if _, ok := store.Validar(tok1); ok {
		t.Fatalf("tok1 debería haberse revocado")
	}
	if _, ok := store.Validar(tok2); ok {
		t.Fatalf("tok2 debería haberse revocado")
	}
	if _, ok := store.Validar(tokOtro); !ok {
		t.Fatalf("tokOtro no debería haberse revocado")
	}

	// Caducidad
	ahora = ahora.Add(time.Hour)
	if _, ok := store.Validar(tokOtro); ok {
		t.Fatalf("tokOtro debería haber caducado")
	}
}

func TestStoreLimpiarExpiradas(t *testing.T) {
	ahora := time.Date(2026, 12, 28, 10, 0, 0, 0, time.UTC)
	store := NewStore(30 * time.Minute)
	store.now = func() time.Time { return ahora }

	tok1, _, _ := store.Crear("u1", false)
	ahora = ahora.Add(20 * time.Minute)
	tok2, _, _ := store.Crear("u2", false)

	ahora = ahora.Add(15 * time.Minute) // u1 caducada (35m), u2 activa (15m)
	n := store.LimpiarExpiradas()
	if n != 1 {
		t.Fatalf("esperaba 1 sesión limpiada, obtuve %d", n)
	}
	if _, ok := store.Validar(tok1); ok {
		t.Fatalf("tok1 debería estar eliminada")
	}
	if _, ok := store.Validar(tok2); !ok {
		t.Fatalf("tok2 debería seguir activa")
	}

	store.RevocarToken(tok2)
	if _, ok := store.Validar(tok2); ok {
		t.Fatalf("tok2 debería haberse revocado")
	}
}
