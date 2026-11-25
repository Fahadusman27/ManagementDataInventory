package config

import (
	"fmt"
	"strings"
)

// Config menampung semua konfigurasi aplikasi backend
type Config struct {
	AppPort                  string
	DBHost                   string
	DBPort                   string
	DBUser                   string
	DBPass                   string
	DBName                   string
	DBEncrypt                string
	DBTrustServerCertificate string
	JWTSecret                string
	CookieSecret             string
	CookieSecure             string
	ResponseEncryptionKey    string
	CORSAllowedOrigins       []string
}

// LoadConfig memuat semua konfigurasi aplikasi dari file .env atau OS environment.
// Gagal (fail-closed) jika JWT_SECRET atau RESPONSE_ENCRYPTION_KEY tidak valid.
func LoadConfig() (*Config, error) {
	LoadEnv()

	jwtSecret := GetEnv("JWT_SECRET", "")
	if len(jwtSecret) < 32 {
		return nil, fmt.Errorf("JWT_SECRET wajib diatur di environment/.env minimal 32 karakter (saat ini: %d)", len(jwtSecret))
	}

	respEncKey := GetEnv("RESPONSE_ENCRYPTION_KEY", "")
	if len(respEncKey) < 32 {
		return nil, fmt.Errorf("RESPONSE_ENCRYPTION_KEY wajib diatur di environment/.env minimal 32 karakter (disarankan 64 karakter hex)")
	}

	originsRaw := GetEnv("CORS_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
	var origins []string
	for _, part := range strings.Split(originsRaw, ",") {
		trimmed := strings.TrimSpace(part)
		if trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	return &Config{
		AppPort:                  GetEnv("PORT", "9988"),
		DBHost:                   GetEnv("DB_HOST", "localhost"),
		DBPort:                   GetEnv("DB_PORT", "1433"),
		DBUser:                   GetEnv("DB_USER", ""),
		DBPass:                   GetEnv("DB_PASS", ""),
		DBName:                   GetEnv("DB_NAME", "adi_dashboard"),
		DBEncrypt:                GetEnv("DB_ENCRYPT", "true"),
		DBTrustServerCertificate: GetEnv("DB_TRUST_SERVER_CERT", "false"),
		JWTSecret:                jwtSecret,
		CookieSecret:             GetEnv("COOKIE_SECRET", ""),
		CookieSecure:             GetEnv("COOKIE_SECURE", "auto"),
		ResponseEncryptionKey:    respEncKey,
		CORSAllowedOrigins:       origins,
	}, nil
}
