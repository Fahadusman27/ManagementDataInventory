package main

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"time"

	"backend/config"
	deliveryHTTP "backend/internal/delivery/http"

	_ "github.com/denisenkom/go-mssqldb"
)

func main() {
	// 1. Load Konfigurasi dari .env
	cfg := config.LoadConfig()
	if cfg.DBHost == "" {
		// cfg.DBHost = "localhost"
		cfg.DBHost = "172.16.1.7"
	}
	if cfg.DBPort == "" {
		cfg.DBPort = "1433" // SQL Server default port
	}
	if cfg.DBUser == "" {
		cfg.DBUser = "sa"
	}
	if cfg.DBName == "" {
		cfg.DBName = "adi_dashboard"
	}

	// 2. Format DSN SQL Server
	// encrypt=disable: skip TLS jika SQL Server tidak pakai SSL
	dsn := fmt.Sprintf("sqlserver://%s:%s@%s:%s?database=%s&encrypt=disable",
		cfg.DBUser,
		cfg.DBPass,
		cfg.DBHost,
		cfg.DBPort,
		cfg.DBName,
	)

	db, err := sql.Open("sqlserver", dsn)
	if err != nil {
		log.Fatalf("Gagal membuka koneksi SQL Server: %v", err)
	}
	defer db.Close()

	// Connection Pool Optimization: menjaga koneksi tetap warm & menghindari overhead TCP handshake
	db.SetMaxOpenConns(50)
	db.SetMaxIdleConns(25)
	db.SetConnMaxLifetime(30 * time.Minute)
	db.SetConnMaxIdleTime(5 * time.Minute)

	// Verifikasi koneksi ke database SQL Server
	if err := db.Ping(); err != nil {
		log.Fatalf("Gagal terhubung ke SQL Server (%s:%s/%s): %v", cfg.DBHost, cfg.DBPort, cfg.DBName, err)
	}
	log.Printf("Berhasil terhubung ke SQL Server: %s", cfg.DBName)

	// 3. Inisialisasi Handler & Router
	syncHandler := deliveryHTTP.NewSyncHandler(db)

	// 🔥 Auto Pre-warm Cache: Otomatis memanaskan dan me-refresh data default di background
	// Pengguna selalu mendapatkan response instan (< 10 ms) tanpa menunggu 60 detik query SQL Server
	syncHandler.StartCacheWarmer(5 * time.Minute)

	router := deliveryHTTP.NewRouter(syncHandler)

	// 4. Jalankan HTTP Server
	port := ":8080"
	fmt.Printf("🚀 Server Backend Go berjalan di http://localhost%s (Port 8080)\n", port)
	if err := http.ListenAndServe(port, router); err != nil {
		log.Fatalf("Server gagal berjalan: %v", err)
	}
}
