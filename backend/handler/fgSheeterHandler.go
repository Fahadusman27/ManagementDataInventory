package handler

import (
	"net/http"

	"backend/middleware"
	"backend/pkg/response"
	"backend/service"
)

// FGSheeterHandler menangani protokol HTTP untuk endpoint Finished Goods Sheeter.
type FGSheeterHandler struct {
	fgSheeterSvc   service.FGSheeterService
	dashSvc        service.DashboardService
	refreshLimiter *middleware.RateLimiter
}

func NewFGSheeterHandler(
	fgSheeterSvc service.FGSheeterService,
	dashSvc service.DashboardService,
	refreshLimiter *middleware.RateLimiter,
) *FGSheeterHandler {
	return &FGSheeterHandler{
		fgSheeterSvc:   fgSheeterSvc,
		dashSvc:        dashSvc,
		refreshLimiter: refreshLimiter,
	}
}

func (h *FGSheeterHandler) GetFGSheeter(w http.ResponseWriter, r *http.Request) {
	start, end, err := ParseDateRange(r, h.dashSvc)
	if err != nil {
		writeHandlerError(w, err, "Format tanggal tidak valid")
		return
	}

	force := isForceRefreshRequested(r)
	if force && !allowForceRefresh(r, h.refreshLimiter) {
		writeHandlerError(w, rateLimitError{"Terlalu sering memaksa refresh cache. Coba lagi sebentar."}, "Rate limit")
		return
	}

	payload, fromCache, err := h.fgSheeterSvc.BuildFGSheeterDashboard(r.Context(), start, end, force)
	if err != nil {
		writeHandlerError(w, err, "Gagal mengambil data FG Sheeter")
		return
	}

	writeCacheHeader(w, fromCache)
	response.JSON(w, http.StatusOK, payload)
}
