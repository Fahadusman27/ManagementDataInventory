package config

import (
	"log"
	"os"
	"strings"

	"github.com/joho/godotenv"
)

// LoadEnv memuat variabel lingkungan dari file .env (atau ../.env)
func LoadEnv() {
	if err := godotenv.Load(); err != nil {
		if errParent := godotenv.Load("../.env"); errParent != nil {
			log.Println("ℹ️ File .env tidak ditemukan, membaca environment variables sistem OS")
		}
	}
}

// GetEnv mengambil nilai environment variable dengan nilai fallback default
func GetEnv(key, fallback string) string {
	val := strings.TrimSpace(os.Getenv(key))
	if val == "" {
		return fallback
	}
	return val
}
