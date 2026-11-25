package routes

import (
	"database/sql"
	"net/http"
	"time"

	"backend/config"
	"backend/handler"
	"backend/middleware"
	"backend/pkg/cache"
	"backend/pkg/crypto"
	"backend/repository"
	"backend/service"

	"github.com/go-chi/chi/v5"
	chiMiddleware "github.com/go-chi/chi/v5/middleware"
)

// SetupRouter merangkai dependency injection lengkap: DB -> Repository -> Service -> Handler -> Routes.
func SetupRouter(cfg *config.Config, db *sql.DB, sharedCache *cache.MemoryCache) (http.Handler, service.DashboardService) {
	userRepo := repository.NewUserRepository(db)
	stockRepo := repository.NewStockRepository(db)
	fgRollRepo := repository.NewFGRollRepository(db)
	fgSheeterRepo := repository.NewFGSheeterRepository(db)

	authSvc := service.NewAuthService(userRepo, cfg.JWTSecret)
	stockSvc := service.NewStockService(stockRepo, sharedCache)
	fgRollSvc := service.NewFGRollService(fgRollRepo, sharedCache)
	fgSheeterSvc := service.NewFGSheeterService(fgSheeterRepo, sharedCache)
	dashSvc := service.NewDashboardService(fgRollSvc, fgSheeterSvc, stockSvc, sharedCache)

	router := InitRouter(cfg, authSvc, stockSvc, fgRollSvc, fgSheeterSvc, dashSvc)
	return router, dashSvc
}

// InitRouter merangkai Service -> Handler -> Middleware -> Endpoint routes.
func InitRouter(
	cfg *config.Config,
	authSvc service.AuthService,
	stockSvc service.StockService,
	fgRollSvc service.FGRollService,
	fgSheeterSvc service.FGSheeterService,
	dashSvc service.DashboardService,
) http.Handler {
	r := chi.NewRouter()

	revStore := middleware.NewTokenRevocationStore()
	loginLimiter := middleware.NewRateLimiter(10, 1*time.Minute)
	refreshLimiter := middleware.NewRateLimiter(6, 1*time.Minute)

	cookieKey, _ := crypto.DeriveCookieKey(cfg.CookieSecret, cfg.JWTSecret)
	respKey, _ := crypto.DeriveResponseKey(cfg.ResponseEncryptionKey)

	healthH := handler.NewHealthHandler()
	authH := handler.NewAuthHandler(authSvc, revStore, loginLimiter, cookieKey, cfg.CookieSecure)
	stockH := handler.NewStockHandler(stockSvc, dashSvc, refreshLimiter)
	fgRollH := handler.NewFGRollHandler(fgRollSvc, dashSvc, refreshLimiter)
	fgSheeterH := handler.NewFGSheeterHandler(fgSheeterSvc, dashSvc, refreshLimiter)

	// 1. Global Middleware
	r.Use(chiMiddleware.Logger)
	r.Use(chiMiddleware.Recoverer)
	r.Use(chiMiddleware.Compress(5))
	r.Use(middleware.SecurityHeadersMiddleware)
	r.Use(middleware.CORSMiddleware(cfg.CORSAllowedOrigins))

	// 2. Root & Health Check Routes
	r.Get("/", healthH.Root)
	r.Get("/health", healthH.Health)
	r.Get("/robots.txt", healthH.RobotsTxt)

	// 3. Legacy API compatibility routes (terproteksi + enkripsi JSON)
	r.Route("/api", func(sub chi.Router) {
		sub.Use(middleware.ResponseEncryptionMiddleware(respKey))
		sub.Use(middleware.AuthMiddleware(cfg.JWTSecret, revStore, cookieKey))
		sub.Use(middleware.RequireRole("PPIC"))

		RegisterStockRoutes(sub, stockH)
	})

	// 4. Grouping API v1: /api/v1/...
	r.Route("/api/v1", func(api chi.Router) {
		api.Use(middleware.ResponseEncryptionMiddleware(respKey))

		api.Get("/", healthH.APIReady)

		// 4a. Rute Publik: Login / Otentikasi
		RegisterAuthPublicRoutes(api, authH)

		// 4b. Rute Terproteksi: Token JWT (via HttpOnly encrypted cookie / Bearer) + Role PPIC
		api.Group(func(protected chi.Router) {
			protected.Use(middleware.AuthMiddleware(cfg.JWTSecret, revStore, cookieKey))
			protected.Use(middleware.RequireRole("PPIC"))

			RegisterAuthProtectedRoutes(protected, authH)
			RegisterStockRoutes(protected, stockH)
			RegisterFGRollRoutes(protected, fgRollH)
			RegisterFGSheeterRoutes(protected, fgSheeterH)
			RegisterCacheRoutes(protected, stockH)
		})
	})

	return r
}
