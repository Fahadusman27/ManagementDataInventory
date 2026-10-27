package config

import (
	"database/sql"
	"fmt"
	"log"
	"time"

	_ "github.com/denisenkom/go-mssqldb"
)

// InitDB menginisialisasi connection pool SQL Server dengan parameter optimasi
func InitDB(cfg *Config) (*sql.DB, error) {
	dsn := fmt.Sprintf("sqlserver://%s:%s@%s:%s?database=%s&encrypt=disable",
		cfg.DBUser,
		cfg.DBPass,
		cfg.DBHost,
		cfg.DBPort,
		cfg.DBName,
	)

	db, err := sql.Open("sqlserver", dsn)
	if err != nil {
		return nil, fmt.Errorf("gagal membuka koneksi SQL Server: %w", err)
	}

	// Connection Pool Optimization
	db.SetMaxOpenConns(50)
	db.SetMaxIdleConns(25)
	db.SetConnMaxLifetime(30 * time.Minute)
	db.SetConnMaxIdleTime(5 * time.Minute)

	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("gagal terhubung ke SQL Server (%s:%s/%s): %w", cfg.DBHost, cfg.DBPort, cfg.DBName, err)
	}

	log.Printf("✅ Berhasil terhubung ke SQL Server: %s (%s:%s)", cfg.DBName, cfg.DBHost, cfg.DBPort)
	return db, nil
}
