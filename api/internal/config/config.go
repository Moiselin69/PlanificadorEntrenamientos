package config

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

// DBConfig contiene los parámetros de conexión a MySQL para planificador_app.
type DBConfig struct {
	User     string
	Password string
	Net      string
	Addr     string
	DBName   string
	TimeZone string
	TLS      string
}

// Config agrupa toda la configuración de la API.
type Config struct {
	DB                  DBConfig
	APIAddr             string
	SessionTTL          time.Duration
	CookieName          string
	CookieSecure        bool
	AuthRateLimitMax    int
	AuthRateLimitWindow time.Duration
	TrustedProxies      []string
}

// Cargar lee la configuración desde variables de entorno con valores por defecto seguros.
func Cargar() (Config, error) {
	sessionTTL, err := envDuration("SESSION_TTL", 24*time.Hour)
	if err != nil {
		return Config{}, fmt.Errorf("SESSION_TTL inválido: %w", err)
	}
	if sessionTTL <= 0 {
		return Config{}, fmt.Errorf("SESSION_TTL debe ser mayor que cero")
	}

	cookieSecure, err := envBool("COOKIE_SECURE", true)
	if err != nil {
		return Config{}, fmt.Errorf("COOKIE_SECURE inválido: %w", err)
	}

	rateMax, err := envInt("AUTH_RATE_LIMIT_MAX", 20)
	if err != nil {
		return Config{}, fmt.Errorf("AUTH_RATE_LIMIT_MAX inválido: %w", err)
	}

	rateWindow, err := envDuration("AUTH_RATE_LIMIT_WINDOW", time.Minute)
	if err != nil {
		return Config{}, fmt.Errorf("AUTH_RATE_LIMIT_WINDOW inválido: %w", err)
	}

	var proxies []string
	if raw := strings.TrimSpace(os.Getenv("TRUSTED_PROXIES")); raw != "" {
		for _, p := range strings.Split(raw, ",") {
			if p = strings.TrimSpace(p); p != "" {
				proxies = append(proxies, p)
			}
		}
	}

	return Config{
		DB: DBConfig{
			User:     envString("DB_USER", "planificador_app"),
			Password: os.Getenv("DB_PASSWORD"),
			Net:      envString("DB_NET", "tcp"),
			Addr:     envString("DB_ADDR", "127.0.0.1:3306"),
			DBName:   envString("DB_NAME", "planificador"),
			TimeZone: strings.TrimSpace(os.Getenv("DB_TIMEZONE")),
			TLS:      strings.TrimSpace(os.Getenv("DB_TLS")),
		},
		APIAddr:             envString("API_ADDR", ":3000"),
		SessionTTL:          sessionTTL,
		CookieName:          envString("COOKIE_NAME", "planificador_session"),
		CookieSecure:        cookieSecure,
		AuthRateLimitMax:    rateMax,
		AuthRateLimitWindow: rateWindow,
		TrustedProxies:      proxies,
	}, nil
}

func envString(key, def string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return def
}

func envDuration(key string, def time.Duration) (time.Duration, error) {
	v := strings.TrimSpace(os.Getenv(key))
	if v == "" {
		return def, nil
	}
	return time.ParseDuration(v)
}

func envBool(key string, def bool) (bool, error) {
	v := strings.TrimSpace(os.Getenv(key))
	if v == "" {
		return def, nil
	}
	return strconv.ParseBool(v)
}

func envInt(key string, def int) (int, error) {
	v := strings.TrimSpace(os.Getenv(key))
	if v == "" {
		return def, nil
	}
	return strconv.Atoi(v)
}
