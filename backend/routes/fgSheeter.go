package routes

import (
	"encoding/json"
	"net/http"

	"backend/service"

	"github.com/go-chi/chi/v5"
)

// RegisterFGSheeterRoutes mendaftarkan endpoint Finished Goods Sheeter
func RegisterFGSheeterRoutes(r chi.Router, fgSheeterSvc service.FGSheeterService, dashSvc service.DashboardService) {
	r.Get("/fg-sheeter", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		start, end, err := parseDateRangeFromQuery(r, dashSvc)
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
			return
		}

		force := r.URL.Query().Get("force") == "true" || r.URL.Query().Get("refresh") == "true"
		data, fromCache, err := fgSheeterSvc.GetFGSheeter(r.Context(), start, end, force)
		if err != nil {
			w.WriteHeader(http.StatusInternalServerError)
			json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
			return
		}

		if fromCache {
			w.Header().Set("X-Cache", "HIT")
		} else {
			w.Header().Set("X-Cache", "MISS")
		}

		capTon := fgSheeterSvc.GetWarehouseCapacity(r.Context(), "FG Sheeter")
		if capTon <= 0 {
			capTon = 5000.0
		}
		FGSheeterCapacityTon := capTon

		endDateStr := end.Format("2006-01-02")
		hasEndDate := false
		for _, row := range data {
			if row.Tanggal.Valid && row.Tanggal.Time.Format("2006-01-02") == endDateStr {
				hasEndDate = true
				break
			}
		}

		targetDateStr := endDateStr
		if !hasEndDate && len(data) > 0 {
			latest := ""
			for _, row := range data {
				if row.Tanggal.Valid {
					tStr := row.Tanggal.Time.Format("2006-01-02")
					if tStr > latest {
						latest = tStr
					}
				}
			}
			if latest != "" {
				targetDateStr = latest
			}
		}

		var endStockKgAtEndDate float64
		var endStockPalletAtEndDate float64
		var endStockPackAtEndDate float64
		var endStockRpAtEndDate float64
		for _, row := range data {
			if row.Tanggal.Valid && row.Tanggal.Time.Format("2006-01-02") == targetDateStr {
				endStockKgAtEndDate += row.EndStock_Kg.Float64
				endStockPalletAtEndDate += row.EndStock_Pallet.Float64
				endStockPackAtEndDate += row.EndStock_Pack.Float64
				endStockRpAtEndDate += row.EndStock_Rp.Float64
			}
		}

		totalEndTon := endStockKgAtEndDate / 1000.0
		totalEndRpJt := endStockRpAtEndDate / 1_000_000.0
		utilPct := 0.0
		if FGSheeterCapacityTon > 0 {
			utilPct = (totalEndTon / FGSheeterCapacityTon) * 100.0
		}
		status := "Normal"
		if utilPct >= 100 {
			status = "Overcapacity"
		} else if utilPct >= 90 {
			status = "Warning"
		}

		warehouseUtil := map[string]interface{}{
			"tipe":             "FG Sheeter",
			"targetDate":       targetDateStr,
			"maxCapacityTon":   FGSheeterCapacityTon,
			"totalEndStockTon": totalEndTon,
			"totalEndStockRp":  totalEndRpJt,
			"utilizationPct":   utilPct,
			"status":           status,
		}

		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":                  "success",
			"total":                   len(data),
			"startDate":               start.Format("2006-01-02"),
			"endDate":                 end.Format("2006-01-02"),
			"endStockKgAtEndDate":     endStockKgAtEndDate,
			"endStockPalletAtEndDate": endStockPalletAtEndDate,
			"endStockPackAtEndDate":   endStockPackAtEndDate,
			"warehouseUtil":           warehouseUtil,
			"data":                    data,
		})
	})
}
