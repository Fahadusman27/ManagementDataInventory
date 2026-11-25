package routes

import (
	"backend/handler"

	"github.com/go-chi/chi/v5"
)

// RegisterStockRoutes memetakan endpoint inventaris material ke StockHandler.
func RegisterStockRoutes(r chi.Router, h *handler.StockHandler) {
	r.Get("/stock/{type}", h.GetStockByType)
	r.Get("/stock-harian", h.GetStockHarian)
}

// RegisterCacheRoutes memetakan endpoint manajemen cache ke StockHandler.
func RegisterCacheRoutes(r chi.Router, h *handler.StockHandler) {
	r.Post("/cache/clear", h.ClearCache)
}
