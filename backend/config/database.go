package config

import (
	"database/sql"
	"fmt"
	"log"
	"net"
	"net/url"
	"strings"
	"time"

	_ "github.com/denisenkom/go-mssqldb"
)

// InitDB menginisialisasi connection pool SQL Server dengan parameter optimasi dan encoding DSN aman
func InitDB(cfg *Config) (*sql.DB, error) {
	encrypt := strings.TrimSpace(cfg.DBEncrypt)
	if encrypt == "" {
		encrypt = "true"
	}

	q := url.Values{}
	q.Set("database", cfg.DBName)
	q.Set("encrypt", encrypt)
	if strings.EqualFold(strings.TrimSpace(cfg.DBTrustServerCertificate), "true") {
		q.Set("TrustServerCertificate", "true")
	}

	dsnURL := &url.URL{
		Scheme:   "sqlserver",
		User:     url.UserPassword(cfg.DBUser, cfg.DBPass),
		Host:     net.JoinHostPort(cfg.DBHost, cfg.DBPort),
		RawQuery: q.Encode(),
	}

	db, err := sql.Open("sqlserver", dsnURL.String())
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
