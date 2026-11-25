package main

import (
	"fmt"
	"log"
	"net/http"
	"time"

	"backend/config"
	"backend/pkg/cache"
	"backend/pkg/logger"
	"backend/routes"
)

func main() {
	// 1. Inisialisasi Logger & Konfigurasi
	logger.InitLogger()
	cfg, err := config.LoadConfig()
	if err != nil {
		log.Fatalf("❌ Konfigurasi tidak valid: %v", err)
	}

	// 2. Hubungkan ke Database SQL Server
	db, err := config.InitDB(cfg)
	if err != nil {
		log.Fatalf("❌ Gagal terhubung ke database SQL Server: %v", err)
	}
	defer db.Close()

	// 3. Inisialisasi In-Memory Cache Global
	sharedCache := cache.NewMemoryCache(5 * time.Minute)

	// 4. Wiring Dependency Injection & Routes (DB -> Repository -> Service -> Handler -> Routes)
	router, dashSvc := routes.SetupRouter(cfg, db, sharedCache)

	// 5. Background Cache Warmer
	dashSvc.StartCacheWarmer(5 * time.Minute)

	// 6. Jalankan HTTP Server dengan timeout eksplisit
	port := ":" + cfg.AppPort
	srv := &http.Server{
		Addr:              port,
		Handler:           router,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      200 * time.Second,
		IdleTimeout:       120 * time.Second,
	}
	fmt.Printf("🚀 Server Backend Go berjalan di http://localhost%s (Port %s)\n", port, cfg.AppPort)
	if err := srv.ListenAndServe(); err != nil {
		log.Fatalf("Server gagal berjalan: %v", err)
	}
}
