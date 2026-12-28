package db

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/go-sql-driver/mysql"

	"planificador/api/internal/apierror"
	"planificador/api/internal/config"
)

// Client encapsula las tres formas de invocar procedimientos almacenados en MySQL:
// sin resultado (Ejecutar), con parámetro OUT @id (Crear) y con uno o más resultados (Consultar).
type Client struct {
	db *sql.DB
}

// NewClient crea un cliente sobre un *sql.DB ya abierto.
func NewClient(db *sql.DB) *Client {
	return &Client{db: db}
}

// AbrirDB abre el pool de conexiones hacia MySQL usando la cuenta configurada (por defecto planificador_app).
func AbrirDB(ctx context.Context, cfg config.DBConfig) (*sql.DB, error) {
	if cfg.Password == "" {
		return nil, errors.New("DB_PASSWORD es obligatorio")
	}

	mc := mysql.NewConfig()
	mc.User = cfg.User
	mc.Passwd = cfg.Password
	mc.Net = cfg.Net
	mc.Addr = cfg.Addr
	mc.DBName = cfg.DBName
	mc.ParseTime = false // las fechas llegan como texto AAAA-MM-DD / AAAA-MM-DD HH:MM:SS

	if cfg.TLS != "" {
		mc.TLSConfig = cfg.TLS
	}
	if cfg.TimeZone != "" {
		tz := cfg.TimeZone
		if !strings.HasPrefix(tz, "'") {
			tz = "'" + tz + "'"
		}
		mc.Params = map[string]string{
			"time_zone": tz,
		}
	}

	conector, err := mysql.NewConnector(mc)
	if err != nil {
		return nil, fmt.Errorf("configuración de MySQL no válida: %w", err)
	}

	sqlDB := sql.OpenDB(conector)
	sqlDB.SetMaxOpenConns(20)
	sqlDB.SetMaxIdleConns(10)
	sqlDB.SetConnMaxLifetime(5 * time.Minute)

	pingCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	if err := sqlDB.PingContext(pingCtx); err != nil {
		_ = sqlDB.Close()
		return nil, fmt.Errorf("no se pudo conectar con MySQL: %w", err)
	}

	return sqlDB, nil
}

// Ejecutar invoca un procedimiento almacenado que no devuelve filas ni parámetro OUT.
func (c *Client) Ejecutar(ctx context.Context, call string, args ...any) error {
	_, err := c.db.ExecContext(ctx, call, args...)
	return apierror.Traducir(err)
}

// Crear invoca un procedimiento con parámetro OUT @id y lee @id por la misma conexión.
func (c *Client) Crear(ctx context.Context, call string, args ...any) (int64, error) {
	con, err := c.db.Conn(ctx)
	if err != nil {
		return 0, err
	}
	defer con.Close()

	if _, err := con.ExecContext(ctx, call, args...); err != nil {
		return 0, apierror.Traducir(err)
	}

	var id int64
	if err := con.QueryRowContext(ctx, "SELECT @id").Scan(&id); err != nil {
		return 0, apierror.Traducir(err)
	}
	return id, nil
}

// Consultar invoca un procedimiento que devuelve uno o varios conjuntos de resultados.
// Cada lector recibe las filas de su resultado en orden.
func (c *Client) Consultar(ctx context.Context, call string, args []any, leer ...func(*sql.Rows) error) error {
	rows, err := c.db.QueryContext(ctx, call, args...)
	if err != nil {
		return apierror.Traducir(err)
	}
	defer rows.Close()

	for i, f := range leer {
		if i > 0 && !rows.NextResultSet() {
			if err := rows.Err(); err != nil {
				return apierror.Traducir(err)
			}
			return errors.New("faltan resultados en " + call)
		}
		for rows.Next() {
			if err := f(rows); err != nil {
				return err
			}
		}
		if err := rows.Err(); err != nil {
			return apierror.Traducir(err)
		}
	}
	return nil
}
