package routes

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"backend/model"
	"backend/service"

	"github.com/go-chi/chi/v5"
)

// RegisterStockRoutes mendaftarkan endpoint inventaris material
func RegisterStockRoutes(r chi.Router, stockSvc service.StockService, dashSvc service.DashboardService) {
	// Handler GET /stock/{type}
	handleGetStockByType := func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		tipe := strings.ToUpper(strings.TrimSpace(chi.URLParam(r, "type")))
		if tipe == "" {
			tipe = strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("type")))
			if tipe == "" {
				tipe = strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("tipe")))
			}
		}

		categoryName, isValid := model.AllowedStockTypes[tipe]
		if !isValid {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]interface{}{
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
			defaultStart, defaultEnd := dashSvc.GetDefaultDateRange()
			if startStr == "" {
				startStr = defaultStart.Format("2006-01-02")
			}
			if endStr == "" {
				endStr = defaultEnd.Format("2006-01-02")
			}
		}

		if _, err := time.Parse("2006-01-02", startStr); err != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]interface{}{
				"status":  "error",
				"message": "Format startDate tidak valid. Gunakan format YYYY-MM-DD",
			})
			return
		}
		if _, err := time.Parse("2006-01-02", endStr); err != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]interface{}{
				"status":  "error",
				"message": "Format endDate tidak valid. Gunakan format YYYY-MM-DD",
			})
			return
		}

		force := r.URL.Query().Get("force") == "true" || r.URL.Query().Get("refresh") == "true"
		result, fromCache, err := stockSvc.GetStockByType(r.Context(), tipe, startStr, endStr, force)
		if err != nil {
			w.WriteHeader(http.StatusInternalServerError)
			json.NewEncoder(w).Encode(map[string]interface{}{
				"status":  "error",
				"message": fmt.Sprintf("Gagal mengambil data inventaris %s: %v", categoryName, err),
			})
			return
		}

		if fromCache {
			w.Header().Set("X-Cache", "HIT")
		} else {
			w.Header().Set("X-Cache", "MISS")
		}

		// 1. Warehouse Util & Max Capacity untuk Raw Material (Tipe B)
		var warehouseUtil map[string]interface{}
		if tipe == "B" {
			rmCap := stockSvc.GetWarehouseCapacity(r.Context(), "B")
			if rmCap <= 0 {
				rmCap = 24500.0
			}
			RMCapacityTon := rmCap
			var totalEndStockTon float64
			for _, row := range result.Data {
				if v, ok := row["EndStock_Unit"]; ok && v != nil {
					totalEndStockTon += toFloatVal(v)
				} else if v, ok := row["EndStock"]; ok && v != nil {
					totalEndStockTon += toFloatVal(v)
				}
			}
			utilPct := 0.0
			if RMCapacityTon > 0 {
				utilPct = (totalEndStockTon / RMCapacityTon) * 100.0
			}
			status := "Normal"
			if utilPct >= 100 {
				status = "Overcapacity"
			} else if utilPct >= 90 {
				status = "Warning"
			}
			warehouseUtil = map[string]interface{}{
				"tipe":           "B",
				"category":       "Raw Material",
				"maxCapacityTon": RMCapacityTon,
				"totalEndStock":  totalEndStockTon,
				"utilizationPct": utilPct,
				"status":         status,
			}
		}

		// 2. Filter Item Expired untuk Chemical (Tipe K)
		var expiredItems []map[string]interface{}
		if tipe == "K" {
			for _, row := range result.Data {
				st := strings.ToLower(toStrVal(row["ExpiredStatus"]))
				sisa := toFloatVal(row["SisaHari"])
				if strings.Contains(st, "expired") || (sisa <= 0 && row["SisaHari"] != nil) {
					expiredItems = append(expiredItems, row)
				}
			}
		}

		// Opsi query ?expired_only=true untuk Chemical
		responseData := result.Data
		if r.URL.Query().Get("expired_only") == "true" && tipe == "K" {
			responseData = expiredItems
		}

		resp := map[string]interface{}{
			"status":            "success",
			"type":              result.Type,
			"categoryName":      result.CategoryName,
			"startDate":         result.StartDate,
			"endDate":           result.EndDate,
			"total":             len(responseData),
			"columns":           result.Columns,
			"data":              responseData,
			"overOneYearAlerts": result.OverOneYearAlerts,
		}
		if warehouseUtil != nil {
			resp["warehouseUtil"] = warehouseUtil
		}
		if tipe == "K" {
			resp["expiredCount"] = len(expiredItems)
			resp["expiredItems"] = expiredItems
		}

		json.NewEncoder(w).Encode(resp)
	}

	// Handler GET /stock-harian
	handleGetStockHarian := func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		startStr := strings.TrimSpace(r.URL.Query().Get("dari_tanggal"))
		endStr := strings.TrimSpace(r.URL.Query().Get("sampai_tanggal"))
		tipe := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("tipe")))
		if tipe == "" {
			tipe = "B"
		}

		if startStr == "" || endStr == "" {
			defaultStart, defaultEnd := dashSvc.GetDefaultDateRange()
			if startStr == "" {
				startStr = defaultStart.Format("2006-01-02")
			}
			if endStr == "" {
				endStr = defaultEnd.Format("2006-01-02")
			}
		}

		start, err1 := time.Parse("2006-01-02", startStr)
		end, err2 := time.Parse("2006-01-02", endStr)
		if err1 != nil || err2 != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]string{
				"status": "error",
				"error":  "Format tanggal salah. Gunakan format YYYY-MM-DD",
			})
			return
		}

		data, fromCache, err := stockSvc.GetStockBarang(r.Context(), start, end, tipe, false)
		if err != nil {
			w.WriteHeader(http.StatusInternalServerError)
			json.NewEncoder(w).Encode(map[string]string{
				"status": "error",
				"error":  err.Error(),
			})
			return
		}

		if fromCache {
			w.Header().Set("X-Cache", "HIT")
		} else {
			w.Header().Set("X-Cache", "MISS")
		}

		json.NewEncoder(w).Encode(map[string]interface{}{
			"status": "success",
			"total":  len(data),
			"data":   data,
		})
	}

	r.Get("/stock/{type}", handleGetStockByType)
	r.Get("/stock-harian", handleGetStockHarian)
}

func toFloatVal(val interface{}) float64 {
	if val == nil {
		return 0
	}
	switch v := val.(type) {
	case float64:
		return v
	case float32:
		return float64(v)
	case int:
		return float64(v)
	case int64:
		return float64(v)
	case []byte:
		f, _ := strconv.ParseFloat(string(v), 64)
		return f
	case string:
		f, _ := strconv.ParseFloat(v, 64)
		return f
	default:
		f, _ := strconv.ParseFloat(fmt.Sprint(v), 64)
		return f
	}
}

func toStrVal(val interface{}) string {
	if val == nil {
		return ""
	}
	switch v := val.(type) {
	case []byte:
		return string(v)
	default:
		return fmt.Sprint(v)
	}
}
