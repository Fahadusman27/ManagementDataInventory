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

		endDateStr := end.Format("2006-01-02")
		var endStockKgAtEndDate float64
		var endStockPalletAtEndDate float64
		var endStockPackAtEndDate float64
		for _, row := range data {
			if row.Tanggal.Valid && row.Tanggal.Time.Format("2006-01-02") == endDateStr {
				endStockKgAtEndDate += row.EndStock_Kg.Float64
				endStockPalletAtEndDate += row.EndStock_Pallet.Float64
				endStockPackAtEndDate += row.EndStock_Pack.Float64
			}
		}

		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":                  "success",
			"total":                   len(data),
			"startDate":               start.Format("2006-01-02"),
			"endDate":                 end.Format("2006-01-02"),
			"endStockKgAtEndDate":     endStockKgAtEndDate,
			"endStockPalletAtEndDate": endStockPalletAtEndDate,
			"endStockPackAtEndDate":   endStockPackAtEndDate,
			"data":                    data,
		})
	})
}
