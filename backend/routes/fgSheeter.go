package routes

import (
	"backend/handler"

	"github.com/go-chi/chi/v5"
)

// RegisterFGSheeterRoutes memetakan endpoint Finished Goods Sheeter ke FGSheeterHandler.
func RegisterFGSheeterRoutes(r chi.Router, h *handler.FGSheeterHandler) {
	r.Get("/fg-sheeter", h.GetFGSheeter)
}
