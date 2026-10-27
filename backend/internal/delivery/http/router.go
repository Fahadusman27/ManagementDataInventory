package http

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
)

func NewRouter(handler *InventoryHandler) http.Handler {
	r := chi.NewRouter()

	// Middleware dasar
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Compress(5)) // Kompresi Gzip untuk payload JSON besar (hemat bandwidth 85-90%)

	// Middleware CORS agar frontend (React/Vite) bisa fetch data tanpa terblokir
	r.Use(func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Accept, Authorization, Content-Type")
			if r.Method == "OPTIONS" {
				w.WriteHeader(http.StatusOK)
				return
			}
			next.ServeHTTP(w, r)
		})
	})

	// Root & Health Check routes
	r.Get("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"online","message":"Adiprima Inventory Dashboard Backend API is running"}`))
	})

	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"healthy"}`))
	})

	// Route SEO: robots.txt yang valid untuk memenuhi skor SEO Lighthouse & crawler audit
	r.Get("/robots.txt", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=86400")
		w.Write([]byte("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /api/v1/\n"))
	})

	// Endpoint utama inventaris sesuai spesifikasi: GET /api/stock/:type
	r.Get("/api/stock/{type}", handler.HandleGetStockByType)

	// API Route Group - 100% Menggunakan GET untuk menampilkan data ke frontend
	r.Route("/api/v1", func(r chi.Router) {
		r.Get("/", func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.Write([]byte(`{"message":"API v1 ready"}`))
		})

		// Endpoint inventaris: GET /api/v1/stock/:type (B, P, A, R, S, K)
		r.Get("/stock/{type}", handler.HandleGetStockByType)

		r.Get("/dashboard-summary", handler.HandleGetDashboardSummary)
		r.Get("/stock-harian", handler.HandleGetStockHarian)
		r.Get("/fg-roll", handler.HandleGetFGRoll)

		// Auth endpoint (Otentikasi Karyawan PPIC dari adi_persons.dbo.Karyawan_copy1)
		r.Post("/auth/login", handler.HandleLogin)
		r.Post("/login", handler.HandleLogin)
		r.Get("/fg-roll/summary", handler.HandleGetFGRollSummary)
		r.Get("/fg-roll/charts", handler.HandleGetFGRollCharts)
		r.Get("/fg-roll/table", handler.HandleGetFGRollTable)
		r.Get("/fg-sheeter", handler.HandleGetFGSheeter)

		// Endpoint untuk clear / invalidate cache manual jika ada update data dadakan
		r.Get("/cache/clear", handler.HandleClearCache)
		r.Post("/cache/clear", handler.HandleClearCache)
	})

	return r
}