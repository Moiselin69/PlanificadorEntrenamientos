package main

import (
	"context"
	"log"
	"os/signal"
	"syscall"
	"time"

	"planificador/api/internal/auth"
	"planificador/api/internal/config"
	"planificador/api/internal/db"
	"planificador/api/internal/server"
)

func main() {
	cfg, err := config.Cargar()
	if err != nil {
		log.Fatalf("error de configuración: %v", err)
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	sqlDB, err := db.AbrirDB(ctx, cfg.DB)
	if err != nil {
		log.Fatalf("error al abrir la base de datos: %v", err)
	}
	defer sqlDB.Close()

	sessions := auth.NewStore(cfg.SessionTTL)
	sessions.IniciarLimpieza(ctx, 10*time.Minute)

	app := server.New(cfg, db.NewClient(sqlDB), sessions)

	go func() {
		<-ctx.Done()
		log.Println("cerrando servidor...")
		if err := app.ShutdownWithTimeout(10 * time.Second); err != nil {
			log.Printf("error al cerrar el servidor: %v", err)
		}
	}()

	log.Printf("API escuchando en %s (usuario BD: %s)", cfg.APIAddr, cfg.DB.User)
	if err := app.Listen(cfg.APIAddr); err != nil {
		log.Fatalf("error del servidor: %v", err)
	}
}
