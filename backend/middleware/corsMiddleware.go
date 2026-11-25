package middleware

import (
	"net/http"
	"strings"
)

// CORSMiddleware mengaktifkan Cross-Origin Resource Sharing sesuai daftar origin yang diizinkan.
func CORSMiddleware(allowedOrigins ...[]string) func(http.Handler) http.Handler {
	allowAll := false
	allowedMap := make(map[string]bool)

	if len(allowedOrigins) == 0 || len(allowedOrigins[0]) == 0 {
		allowedMap["http://localhost:5173"] = true
		allowedMap["http://127.0.0.1:5173"] = true
	} else {
		for _, origin := range allowedOrigins[0] {
			trimmed := strings.TrimSpace(origin)
			if trimmed == "*" {
				allowAll = true
			} else if trimmed != "" {
				allowedMap[strings.ToLower(trimmed)] = true
			}
		}
	}

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			origin := strings.TrimSpace(r.Header.Get("Origin"))
			if allowAll {
				if origin != "" {
					w.Header().Set("Access-Control-Allow-Origin", origin)
					w.Header().Set("Vary", "Origin")
					w.Header().Set("Access-Control-Allow-Credentials", "true")
				} else {
					w.Header().Set("Access-Control-Allow-Origin", "*")
				}
			} else if origin != "" && allowedMap[strings.ToLower(origin)] {
				w.Header().Set("Access-Control-Allow-Origin", origin)
				w.Header().Set("Vary", "Origin")
				w.Header().Set("Access-Control-Allow-Credentials", "true")
			}

			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Accept, Authorization, Content-Type, X-Requested-With")

			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusOK)
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}

// SecurityHeadersMiddleware menambahkan header keamanan HTTP standar pada setiap response.
func SecurityHeadersMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		next.ServeHTTP(w, r)
	})
}
