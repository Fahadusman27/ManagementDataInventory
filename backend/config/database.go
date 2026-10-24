package config

import (
	"fmt"
	"log"

	_ "github.com/denisenkom/go-mssqldb"
	"github.com/jmoiron/sqlx"
)

// Databases menampung semua koneksi terisolasi ke masing-masing DB
type Databases struct {
	ManufactureDB *sqlx.DB
	SalesDB       *sqlx.DB
	InventoryDB   *sqlx.DB
	PurchaseDB    *sqlx.DB
	PpicDB        *sqlx.DB
	DashboardDB   *sqlx.DB
}

// connectDB membuat koneksi tunggal ke database spesifik
func connectDB(host, port, user, pass, dbname string) (*sqlx.DB, error) {
	// SQL Server DSN format: sqlserver://user:pass@host:port?database=dbname
	dsn := fmt.Sprintf("sqlserver://%s:%s@%s:%s?database=%s", user, pass, host, port, dbname)

	db, err := sqlx.Connect("sqlserver", dsn)
	if err != nil {
		return nil, fmt.Errorf("error connecting to %s: %w", dbname, err)
	}

	// Connection pool settings
	db.SetMaxOpenConns(50)
	db.SetMaxIdleConns(10)

	log.Printf("Successfully connected to Database: %s", dbname)
	return db, nil
}

// ConnectDB membuat koneksi tunggal ke database spesifik berdasarkan Config
func ConnectDB(cfg *Config) (*sqlx.DB, error) {
	return connectDB(cfg.DBHost, cfg.DBPort, cfg.DBUser, cfg.DBPass, cfg.DBName)
}

// InitDatabases membuka koneksi ke database berdasarkan Config
func InitDatabases(cfg *Config) (*Databases, error) {
	db, err := ConnectDB(cfg)
	if err != nil {
		return nil, err
	}

	dbs := &Databases{
		ManufactureDB: db,
		SalesDB:       db,
		InventoryDB:   db,
		PurchaseDB:    db,
		PpicDB:        db,
		DashboardDB:   db,
	}

	return dbs, nil
}

// Close menutup semua koneksi saat aplikasi mati
func (d *Databases) Close() {
	closed := make(map[*sqlx.DB]bool)
	for _, db := range []*sqlx.DB{d.ManufactureDB, d.SalesDB, d.InventoryDB, d.PurchaseDB, d.PpicDB, d.DashboardDB} {
		if db != nil && !closed[db] {
			db.Close()
			closed[db] = true
		}
	}
}