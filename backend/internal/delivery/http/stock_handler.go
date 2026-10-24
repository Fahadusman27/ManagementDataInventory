package http

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"backend/internal/service"

	"github.com/go-chi/chi/v5"
)

// HandleGetStockByType menangani request GET /api/stock/:type dan /api/v1/stock/:type
// Menerima query parameter startDate & endDate (atau alias dari_tanggal & sampai_tanggal)
func (h *InventoryHandler) HandleGetStockByType(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	// 1. Ekstrak dan validasi parameter :type
	tipe := strings.ToUpper(strings.TrimSpace(chi.URLParam(r, "type")))
	if tipe == "" {
		// Fallback ke query param jika diakses lewat query string
		tipe = strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("type")))
		if tipe == "" {
			tipe = strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("tipe")))
		}
	}

	categoryName, isValidType := service.AllowedStockTypes[tipe]
	if !isValidType {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":  "error",
			"message": fmt.Sprintf("Tipe '%s' tidak valid. Pilihan tipe yang diizinkan: B (Raw Material), P (Finishing Material), A (General Material), R (Fuel), S (Spareparts), K (Chemical)", tipe),
			"allowedTypes": service.AllowedStockTypes,
		})
		return
	}

	// 2. Ekstrak query parameters tanggal
	startStr := strings.TrimSpace(r.URL.Query().Get("startDate"))
	if startStr == "" {
		startStr = strings.TrimSpace(r.URL.Query().Get("dari_tanggal"))
	}

	endStr := strings.TrimSpace(r.URL.Query().Get("endDate"))
	if endStr == "" {
		endStr = strings.TrimSpace(r.URL.Query().Get("sampai_tanggal"))
	}

	// Default date range jika kosong: tanggal 1 bulan berjalan s/d hari ini/kemarin
	if startStr == "" || endStr == "" {
		defaultStart, defaultEnd := GetDefaultDateRange()
		if startStr == "" {
			startStr = defaultStart.Format("2006-01-02")
		}
		if endStr == "" {
			endStr = defaultEnd.Format("2006-01-02")
		}
	}

	// Validasi format tanggal YYYY-MM-DD
	if _, err := time.Parse("2006-01-02", startStr); err != nil {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":  "error",
			"message": "Format startDate tidak valid. Gunakan format YYYY-MM-DD (contoh: 2026-03-01)",
		})
		return
	}
	if _, err := time.Parse("2006-01-02", endStr); err != nil {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":  "error",
			"message": "Format endDate tidak valid. Gunakan format YYYY-MM-DD (contoh: 2026-03-31)",
		})
		return
	}

	// 3. Cek cache (Memory Cache + SingleFlight)
	forceRefresh := r.URL.Query().Get("force") == "true" || r.URL.Query().Get("refresh") == "true"
	cacheKey := fmt.Sprintf("stock_sp:%s:%s:%s", tipe, startStr, endStr)

	if !forceRefresh && h.cache != nil {
		if cachedVal, found := h.cache.Get(cacheKey); found {
			if res, ok := cachedVal.(*service.StockResult); ok {
				w.Header().Set("X-Cache", "HIT")
				json.NewEncoder(w).Encode(map[string]interface{}{
					"status":            "success",
					"type":              res.Type,
					"categoryName":      res.CategoryName,
					"startDate":         res.StartDate,
					"endDate":           res.EndDate,
					"total":             res.Total,
					"columns":           res.Columns,
					"data":              res.Data,
					"overOneYearAlerts": res.OverOneYearAlerts,
				})
				return
			}
		}
	}

	// SingleFlight mutex
	h.flightMu.Lock()
	if h.inFlight == nil {
		h.inFlight = make(map[string]*flightCall)
	}
	if call, ok := h.inFlight[cacheKey]; ok {
		h.flightMu.Unlock()
		call.wg.Wait()
		if call.err != nil {
			w.WriteHeader(http.StatusInternalServerError)
			json.NewEncoder(w).Encode(map[string]interface{}{
				"status":  "error",
				"message": call.err.Error(),
			})
			return
		}
		if res, ok := call.val.(*service.StockResult); ok {
			w.Header().Set("X-Cache", "HIT")
			json.NewEncoder(w).Encode(map[string]interface{}{
				"status":            "success",
				"type":              res.Type,
				"categoryName":      res.CategoryName,
				"startDate":         res.StartDate,
				"endDate":           res.EndDate,
				"total":             res.Total,
				"columns":           res.Columns,
				"data":              res.Data,
				"overOneYearAlerts": res.OverOneYearAlerts,
			})
			return
		}
	}

	flight := new(flightCall)
	flight.wg.Add(1)
	h.inFlight[cacheKey] = flight
	h.flightMu.Unlock()

	// Eksekusi Stored Procedure dengan context timeout independen (3 menit)
	// Catatan: Jangan menggunakan r.Context() karena dalam pola SingleFlight, jika satu request client
	// dibatalkan/refresh tab, context canceled akan membatalkan query database yang sedang berjalan
	// untuk semua client lain yang sedang menunggu.
	ctx, cancel := context.WithTimeout(context.Background(), 180*time.Second)
	defer cancel()

	log.Printf("📊 Menjalankan dbo.P_StockBarang untuk Tipe=%s (%s), Range=%s s/d %s", tipe, categoryName, startStr, endStr)
	result, err := service.GetStockByType(ctx, h.db, tipe, startStr, endStr)

	flight.val = result
	flight.err = err

	if err == nil && h.cache != nil && result != nil {
		// Simpan di RAM cache selama 30 menit
		h.cache.Set(cacheKey, result, 30*time.Minute)
	}

	h.flightMu.Lock()
	delete(h.inFlight, cacheKey)
	h.flightMu.Unlock()

	flight.wg.Done()

	if err != nil {
		log.Printf("❌ Error saat eksekusi P_StockBarang (%s): %v", tipe, err)
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":  "error",
			"message": fmt.Sprintf("Gagal mengambil data inventaris %s: %v", categoryName, err),
		})
		return
	}

	w.Header().Set("X-Cache", "MISS")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":            "success",
		"type":              result.Type,
		"categoryName":      result.CategoryName,
		"startDate":         result.StartDate,
		"endDate":           result.EndDate,
		"total":             result.Total,
		"columns":           result.Columns,
		"data":              result.Data,
		"overOneYearAlerts": result.OverOneYearAlerts,
	})
}
