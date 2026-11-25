package routes

import (
	"backend/handler"

	"github.com/go-chi/chi/v5"
)

// RegisterFGRollRoutes memetakan endpoint Finished Goods Roll ke FGRollHandler.
func RegisterFGRollRoutes(r chi.Router, h *handler.FGRollHandler) {
	r.Get("/fg-roll", h.GetFGRoll)
	r.Get("/fg-roll/summary", h.GetSummary)
	r.Get("/fg-roll/charts", h.GetCharts)
	r.Get("/fg-roll/table", h.GetTable)
}
