package routes

import (
	"encoding/json"
	"net/http"

	"backend/config"
	"backend/middleware"
	"backend/service"

	"github.com/go-chi/chi/v5"
	chiMiddleware "github.com/go-chi/chi/v5/middleware"
)

// InitRouter menginisialisasi router Chi utama dan menggabungkan seluruh modul endpoint API
func InitRouter(
	cfg *config.Config,
	authSvc service.AuthService,
	stockSvc service.StockService,
	fgRollSvc service.FGRollService,
	fgSheeterSvc service.FGSheeterService,
	dashSvc service.DashboardService,
) http.Handler {
	r := chi.NewRouter()

	// 1. Global Middleware
	r.Use(chiMiddleware.Logger)
	r.Use(chiMiddleware.Recoverer)
	r.Use(chiMiddleware.Compress(5))
	r.Use(middleware.CORSMiddleware)

	// 2. Root & Health Check Routes
	r.Get("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"online","message":"Adiprima Inventory Dashboard Backend API is running"}`))
	})

	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"healthy"}`))
	})

	r.Get("/robots.txt", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=86400")
		w.Write([]byte("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /api/v1/\n"))
	})

	// 3. Endpoint kompatibilitas frontend: GET /api/stock/{type}
	r.Route("/api/stock", func(sub chi.Router) {
		RegisterStockRoutes(sub, stockSvc, dashSvc)
	})

	// 4. Grouping API v1: /api/v1/...
	r.Route("/api/v1", func(api chi.Router) {
		api.Get("/", func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.Write([]byte(`{"message":"API v1 ready"}`))
		})

		// Register per-modul
		RegisterAuthRoutes(api, authSvc)
		RegisterStockRoutes(api, stockSvc, dashSvc)
		RegisterFGRollRoutes(api, fgRollSvc, dashSvc)
		RegisterFGSheeterRoutes(api, fgSheeterSvc, dashSvc)
		RegisterDashboardRoutes(api, dashSvc)

		// Cache Clear Handlers
		clearCacheHandler := func(w http.ResponseWriter, r *http.Request) {
			stockSvc.ClearCache()
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]string{
				"status":  "success",
				"message": "Seluruh cache memori backend berhasil dibersihkan",
			})
		}
		api.Get("/cache/clear", clearCacheHandler)
		api.Post("/cache/clear", clearCacheHandler)
	})

	return r
}
