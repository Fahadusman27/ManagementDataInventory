package handler

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"backend/middleware"
	"backend/model"
	"backend/pkg/logger"
	"backend/pkg/response"
	"backend/service"

	"github.com/go-chi/chi/v5"
)

// StockHandler menangani protokol HTTP untuk endpoint inventaris material & pembersihan cache.
type StockHandler struct {
	stockSvc       service.StockService
	dashSvc        service.DashboardService
	refreshLimiter *middleware.RateLimiter
}

func NewStockHandler(
	stockSvc service.StockService,
	dashSvc service.DashboardService,
	refreshLimiter *middleware.RateLimiter,
) *StockHandler {
	return &StockHandler{
		stockSvc:       stockSvc,
		dashSvc:        dashSvc,
		refreshLimiter: refreshLimiter,
	}
}

func (h *StockHandler) GetStockByType(w http.ResponseWriter, r *http.Request) {
	tipe := strings.ToUpper(strings.TrimSpace(chi.URLParam(r, "type")))
	if tipe == "" {
		tipe = strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("type")))
		if tipe == "" {
			tipe = strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("tipe")))
		}
	}

	categoryName, isValid := model.AllowedStockTypes[tipe]
	if !isValid {
		response.JSON(w, http.StatusBadRequest, map[string]interface{}{
			"status":       "error",
			"message":      fmt.Sprintf("Tipe '%s' tidak valid. Pilihan tipe: B, P, A, R, S, K", tipe),
			"allowedTypes": model.AllowedStockTypes,
		})
		return
	}

	startStr := strings.TrimSpace(r.URL.Query().Get("startDate"))
	if startStr == "" {
		startStr = strings.TrimSpace(r.URL.Query().Get("dari_tanggal"))
	}
	endStr := strings.TrimSpace(r.URL.Query().Get("endDate"))
	if endStr == "" {
		endStr = strings.TrimSpace(r.URL.Query().Get("sampai_tanggal"))
	}

	if startStr == "" || endStr == "" {
		defaultStart, defaultEnd := h.dashSvc.GetDefaultDateRange()
		if startStr == "" {
			startStr = defaultStart.Format("2006-01-02")
		}
		if endStr == "" {
			endStr = defaultEnd.Format("2006-01-02")
		}
	}

	startParsed, err1 := time.Parse("2006-01-02", startStr)
	endParsed, err2 := time.Parse("2006-01-02", endStr)
	if err1 != nil || err2 != nil {
		response.Error(w, http.StatusBadRequest, "Format tanggal tidak valid. Gunakan format YYYY-MM-DD")
		return
	}
	if endParsed.Before(startParsed) || endParsed.Sub(startParsed) > 366*24*time.Hour {
		response.Error(w, http.StatusBadRequest, "Rentang tanggal tidak valid (maksimal 366 hari dan endDate >= startDate).")
		return
	}

	force := isForceRefreshRequested(r)
	if force && !allowForceRefresh(r, h.refreshLimiter) {
		response.Error(w, http.StatusTooManyRequests, "Terlalu sering memaksa refresh cache. Coba lagi sebentar.")
		return
	}

	expiredOnly := r.URL.Query().Get("expired_only") == "true"
	respPayload, fromCache, err := h.stockSvc.BuildStockDashboard(r.Context(), tipe, startStr, endStr, force, expiredOnly)
	if err != nil {
		logger.LogError("Gagal mengambil data inventaris %s: %v", categoryName, err)
		response.Error(w, http.StatusInternalServerError, fmt.Sprintf("Gagal mengambil data inventaris %s.", categoryName))
		return
	}

	writeCacheHeader(w, fromCache)
	response.JSON(w, http.StatusOK, respPayload)
}

func (h *StockHandler) GetStockHarian(w http.ResponseWriter, r *http.Request) {
	tipe := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("tipe")))
	if tipe == "" {
		tipe = "B"
	}

	start, end, err := ParseDateRange(r, h.dashSvc)
	if err != nil {
		writeHandlerError(w, err, "Format tanggal salah")
		return
	}

	data, fromCache, err := h.stockSvc.GetStockBarang(r.Context(), start, end, tipe, false)
	if err != nil {
		logger.LogError("Gagal mengambil stock-harian (%s): %v", tipe, err)
		response.JSON(w, http.StatusInternalServerError, map[string]string{
			"status": "error",
			"error":  "Gagal mengambil data stok harian.",
		})
		return
	}

	writeCacheHeader(w, fromCache)
	response.JSON(w, http.StatusOK, map[string]interface{}{
		"status": "success",
		"total":  len(data),
		"data":   data,
	})
}

func (h *StockHandler) ClearCache(w http.ResponseWriter, r *http.Request) {
	if !allowForceRefresh(r, h.refreshLimiter) {
		response.Error(w, http.StatusTooManyRequests, "Terlalu sering membersihkan cache. Coba lagi sebentar.")
		return
	}
	h.stockSvc.ClearCache()
	response.JSON(w, http.StatusOK, map[string]string{
		"status":  "success",
		"message": "Seluruh cache memori backend berhasil dibersihkan",
	})
}
