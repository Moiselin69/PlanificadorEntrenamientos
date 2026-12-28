package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"strings"
	"sync"
	"time"
)

// Session representa una sesión autenticada en el servidor.
type Session struct {
	Usuario  string    `json:"nombre_usuario"`
	EsAdmin  bool      `json:"es_admin"`
	CreadaEn time.Time `json:"creada_en"`
	ExpiraEn time.Time `json:"expira_en"`
}

// Store guarda sesiones activas en memoria indexadas por el hash SHA-256 del token
// y por usuario (sin distinguir mayúsculas, como MySQL) para revocación inmediata.
type Store struct {
	mu     sync.RWMutex
	ttl    time.Duration
	now    func() time.Time
	byHash map[[32]byte]Session
	byUser map[string]map[[32]byte]struct{}
}

// NewStore crea un almacén de sesiones con la duración de vida indicada.
func NewStore(ttl time.Duration) *Store {
	return &Store{
		ttl:    ttl,
		now:    time.Now,
		byHash: make(map[[32]byte]Session),
		byUser: make(map[string]map[[32]byte]struct{}),
	}
}

// Crear genera un token aleatorio de 256 bits y registra la sesión.
// Debe recibir siempre el nombre_usuario devuelto por sp_login_usuario.
func (s *Store) Crear(usuario string, esAdmin bool) (string, Session, error) {
	raw := make([]byte, 32)
	if _, err := rand.Read(raw); err != nil {
		return "", Session{}, err
	}
	token := base64.RawURLEncoding.EncodeToString(raw)
	hash := sha256.Sum256([]byte(token))

	ahora := s.now().UTC()
	ses := Session{
		Usuario:  usuario,
		EsAdmin:  esAdmin,
		CreadaEn: ahora,
		ExpiraEn: ahora.Add(s.ttl),
	}

	claveUsuario := normalizarUsuario(usuario)

	s.mu.Lock()
	defer s.mu.Unlock()
	s.byHash[hash] = ses
	if s.byUser[claveUsuario] == nil {
		s.byUser[claveUsuario] = make(map[[32]byte]struct{})
	}
	s.byUser[claveUsuario][hash] = struct{}{}

	return token, ses, nil
}

// Validar comprueba un token y devuelve la sesión si existe y no ha caducado.
func (s *Store) Validar(token string) (Session, bool) {
	if token == "" {
		return Session{}, false
	}
	hash := sha256.Sum256([]byte(token))

	s.mu.RLock()
	ses, ok := s.byHash[hash]
	s.mu.RUnlock()
	if !ok {
		return Session{}, false
	}

	if !s.now().UTC().Before(ses.ExpiraEn) {
		s.RevocarToken(token)
		return Session{}, false
	}
	return ses, true
}

// RevocarToken elimina una sesión concreta (logout).
func (s *Store) RevocarToken(token string) {
	if token == "" {
		return
	}
	hash := sha256.Sum256([]byte(token))

	s.mu.Lock()
	defer s.mu.Unlock()
	ses, ok := s.byHash[hash]
	if !ok {
		return
	}
	delete(s.byHash, hash)
	claveUsuario := normalizarUsuario(ses.Usuario)
	if hashes, existe := s.byUser[claveUsuario]; existe {
		delete(hashes, hash)
		if len(hashes) == 0 {
			delete(s.byUser, claveUsuario)
		}
	}
}

// RevocarUsuario cierra todas las sesiones activas de un usuario
// (tras cambio de contraseña o eliminación de cuenta).
func (s *Store) RevocarUsuario(usuario string) {
	claveUsuario := normalizarUsuario(usuario)

	s.mu.Lock()
	defer s.mu.Unlock()
	hashes, ok := s.byUser[claveUsuario]
	if !ok {
		return
	}
	for h := range hashes {
		delete(s.byHash, h)
	}
	delete(s.byUser, claveUsuario)
}

// LimpiarExpiradas elimina las sesiones caducadas del almacén.
func (s *Store) LimpiarExpiradas() int {
	ahora := s.now().UTC()
	eliminadas := 0

	s.mu.Lock()
	defer s.mu.Unlock()
	for h, ses := range s.byHash {
		if !ahora.Before(ses.ExpiraEn) {
			delete(s.byHash, h)
			claveUsuario := normalizarUsuario(ses.Usuario)
			if hashes, ok := s.byUser[claveUsuario]; ok {
				delete(hashes, h)
				if len(hashes) == 0 {
					delete(s.byUser, claveUsuario)
				}
			}
			eliminadas++
		}
	}
	return eliminadas
}

// IniciarLimpieza ejecuta LimpiarExpiradas periódicamente hasta que ctx se cancele.
func (s *Store) IniciarLimpieza(ctx context.Context, intervalo time.Duration) {
	if intervalo <= 0 {
		return
	}
	ticker := time.NewTicker(intervalo)
	go func() {
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				s.LimpiarExpiradas()
			}
		}
	}()
}

func normalizarUsuario(u string) string {
	return strings.ToLower(strings.TrimSpace(u))
}
