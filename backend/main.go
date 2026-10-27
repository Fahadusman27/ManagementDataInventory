package main

import (
	"fmt"
	"log"
	"net/http"
	"time"

	"backend/config"
	"backend/pkg/cache"
	"backend/repository"
	"backend/routes"
	"backend/service"
)

func main() {
	// 1. Inisialisasi Logger & Konfigurasi
	config.InitLogger()
	cfg := config.LoadConfig()

	// 2. Hubungkan ke Database SQL Server
	db, err := config.InitDB(cfg)
	if err != nil {
		log.Fatalf("❌ Gagal terhubung ke database SQL Server: %v", err)
	}
	defer db.Close()

	// 3. Inisialisasi In-Memory Cache Global
	sharedCache := cache.NewMemoryCache(5 * time.Minute)

	// 4. Inisialisasi Layer Repository (Data Access)
	userRepo := repository.NewUserRepository(db)
	stockRepo := repository.NewStockRepository(db)
	fgRollRepo := repository.NewFGRollRepository(db)
	fgSheeterRepo := repository.NewFGSheeterRepository(db)

	// 5. Inisialisasi Layer Service (Business Logic)
	authSvc := service.NewAuthService(userRepo, cfg.JWTSecret)
	stockSvc := service.NewStockService(stockRepo, sharedCache)
	fgRollSvc := service.NewFGRollService(fgRollRepo, sharedCache)
	fgSheeterSvc := service.NewFGSheeterService(fgSheeterRepo, sharedCache)
	dashSvc := service.NewDashboardService(fgRollSvc, fgSheeterSvc, stockSvc, sharedCache)

	// 6. 🔥 Background Cache Warmer: Memanaskan cache secara periodik di background
	dashSvc.StartCacheWarmer(5 * time.Minute)

	// 7. Inisialisasi Layer Routes (HTTP Transport)
	router := routes.InitRouter(cfg, authSvc, stockSvc, fgRollSvc, fgSheeterSvc, dashSvc)

	// 8. Jalankan HTTP Server
	port := ":" + cfg.AppPort
	fmt.Printf("🚀 Server Backend Go berjalan di http://localhost%s (Port %s)\n", port, cfg.AppPort)
	if err := http.ListenAndServe(port, router); err != nil {
		log.Fatalf("Server gagal berjalan: %v", err)
	}
}
