package handler

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"backend/middleware"
	"backend/model"
	"backend/pkg/response"
	"backend/service"
)

// FGRollHandler menangani protokol HTTP untuk endpoint Finished Goods Roll.
type FGRollHandler struct {
	fgRollSvc      service.FGRollService
	dashSvc        service.DashboardService
	refreshLimiter *middleware.RateLimiter
}

func NewFGRollHandler(
	fgRollSvc service.FGRollService,
	dashSvc service.DashboardService,
	refreshLimiter *middleware.RateLimiter,
) *FGRollHandler {
	return &FGRollHandler{
		fgRollSvc:      fgRollSvc,
		dashSvc:        dashSvc,
		refreshLimiter: refreshLimiter,
	}
}

func (h *FGRollHandler) getFilteredData(r *http.Request) ([]model.InventoryFGRoll, time.Time, time.Time, error) {
	start, end, err := ParseDateRange(r, h.dashSvc)
	if err != nil {
		return nil, time.Time{}, time.Time{}, err
	}

	force := isForceRefreshRequested(r)
	if force && !allowForceRefresh(r, h.refreshLimiter) {
		return nil, time.Time{}, time.Time{}, rateLimitError{"Terlalu sering memaksa refresh cache. Coba lagi sebentar."}
	}

	data, _, err := h.fgRollSvc.GetFGRoll(r.Context(), start, end, force)
	if err != nil {
		return nil, time.Time{}, time.Time{}, err
	}

	q := r.URL.Query()
	filtered := h.fgRollSvc.FilterFGRoll(data, q["produk[]"], q["pm[]"], q["grammature[]"])
	return filtered, start, end, nil
}

func (h *FGRollHandler) GetFGRoll(w http.ResponseWriter, r *http.Request) {
	data, start, end, err := h.getFilteredData(r)
	if err != nil {
		writeHandlerError(w, err, "Gagal mengambil data FG Roll")
		return
	}

	payload := h.fgRollSvc.BuildFGRollDashboard(r.Context(), data, start, end)
	response.JSON(w, http.StatusOK, payload)
}

func (h *FGRollHandler) GetSummary(w http.ResponseWriter, r *http.Request) {
	data, start, end, err := h.getFilteredData(r)
	if err != nil {
		writeHandlerError(w, err, "Gagal mengambil ringkasan FG Roll")
		return
	}

	summary := h.fgRollSvc.GetFGRollSummary(data, start, end)
	response.JSON(w, http.StatusOK, summary)
}

func (h *FGRollHandler) GetCharts(w http.ResponseWriter, r *http.Request) {
	data, start, end, err := h.getFilteredData(r)
	if err != nil {
		writeHandlerError(w, err, "Gagal mengambil data grafik FG Roll")
		return
	}

	charts := h.fgRollSvc.GetFGRollCharts(data, start, end)
	response.JSON(w, http.StatusOK, charts)
}

func (h *FGRollHandler) GetTable(w http.ResponseWriter, r *http.Request) {
	data, start, end, err := h.getFilteredData(r)
	if err != nil {
		writeHandlerError(w, err, "Gagal mengambil data tabel FG Roll")
		return
	}

	q := r.URL.Query()
	search := strings.ToLower(strings.TrimSpace(q.Get("search")))
	sortBy := strings.TrimSpace(q.Get("sort_by"))
	sortDir := strings.TrimSpace(q.Get("sort_dir"))

	pageNum := 1
	limitNum := 50
	if v := q.Get("page"); v != "" {
		_, _ = fmt.Sscanf(v, "%d", &pageNum)
	}
	if v := q.Get("limit"); v != "" {
		_, _ = fmt.Sscanf(v, "%d", &limitNum)
	}

	table := h.fgRollSvc.GetFGRollTable(data, start, end, search, sortBy, sortDir, pageNum, limitNum)
	response.JSON(w, http.StatusOK, table)
}
