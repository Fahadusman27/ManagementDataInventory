package config

import (
	"log"
	"os"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	DBHost string
	DBPort string
	DBUser string
	DBPass string
	DBName string
}

func LoadConfig() *Config {
	err := godotenv.Load()
	if err != nil {
		// Fallback to parent directory if running from backend folder
		if errParent := godotenv.Load("../.env"); errParent != nil {
			log.Println("No .env file found, reading from OS environment variables")
		}
	}

	return &Config{
		DBHost: strings.TrimSpace(os.Getenv("DB_HOST")),
		DBPort: strings.TrimSpace(os.Getenv("DB_PORT")),
		DBUser: strings.TrimSpace(os.Getenv("DB_USER")),
		DBPass: strings.TrimSpace(os.Getenv("DB_PASS")),
		DBName: strings.TrimSpace(os.Getenv("DB_NAME")),
	}
}
