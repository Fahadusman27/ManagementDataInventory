package config

// Config menampung semua konfigurasi aplikasi backend
type Config struct {
	AppPort   string
	DBHost    string
	DBPort    string
	DBUser    string
	DBPass    string
	DBName    string
	JWTSecret string
}

// LoadConfig memuat semua konfigurasi aplikasi dari file .env atau default
func LoadConfig() *Config {
	LoadEnv()

	return &Config{
		AppPort:   GetEnv("PORT", "9988"),
		DBHost:    GetEnv("DB_HOST", "172.16.1.11"),
		DBPort:    GetEnv("DB_PORT", "1433"),
		DBUser:    GetEnv("DB_USER", "sa"),
		DBPass:    GetEnv("DB_PASS", ""),
		DBName:    GetEnv("DB_NAME", "adi_dashboard"),
		JWTSecret: GetEnv("JWT_SECRET", "adiprima-one-ppic-inventory-secret-2026"),
	}
}
