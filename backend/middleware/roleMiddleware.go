package middleware

import (
	"fmt"
	"net/http"
	"strings"
)

// RequireRole memeriksa apakah pengguna memiliki salah satu role/departemen yang diizinkan (misal PPIC)
func RequireRole(allowedRoles ...string) func(http.Handler) http.Handler {
	allowedMap := make(map[string]bool)
	for _, role := range allowedRoles {
		allowedMap[strings.ToUpper(strings.TrimSpace(role))] = true
	}

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			user := GetUserFromContext(r.Context())
			if user == nil {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusUnauthorized)
				w.Write([]byte(`{"status":"error","message":"Akses ditolak. Pengguna belum terotentikasi."}`))
				return
			}

			userDept := strings.ToUpper(strings.TrimSpace(user.KodeDepartemen))
			if !allowedMap[userDept] {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusForbidden)
				msg := fmt.Sprintf(`{"status":"error","message":"Akses Ditolak: Hanya personil dengan hak akses %v yang diizinkan."}`, allowedRoles)
				w.Write([]byte(msg))
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}
