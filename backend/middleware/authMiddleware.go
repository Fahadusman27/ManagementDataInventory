package middleware

import (
	"context"
	"net/http"
	"strings"

	"backend/config"
	"backend/model"
)

type contextKey string

const UserContextKey = contextKey("user_claims")

// AuthMiddleware memvalidasi token JWT pada header Authorization
func AuthMiddleware(secret string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			authHeader := r.Header.Get("Authorization")
			if authHeader == "" {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusUnauthorized)
				w.Write([]byte(`{"status":"error","message":"Token otentikasi tidak ditemukan. Silakan login terlebih dahulu."}`))
				return
			}

			tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
			tokenStr = strings.TrimSpace(tokenStr)

			claims, err := config.ValidateToken(secret, tokenStr)
			if err != nil {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusUnauthorized)
				w.Write([]byte(`{"status":"error","message":"Token tidak valid atau telah kadaluwarsa."}`))
				return
			}

			// Simpan claims ke request context
			ctx := context.WithValue(r.Context(), UserContextKey, claims)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// GetUserFromContext mengekstrak data user dari context
func GetUserFromContext(ctx context.Context) *model.User {
	if val := ctx.Value(UserContextKey); val != nil {
		if claims, ok := val.(*config.TokenClaims); ok {
			return &model.User{
				NomorID:        claims.NomorID,
				Nama:           claims.Nama,
				KodeDepartemen: claims.Departemen,
			}
		}
	}
	return nil
}
