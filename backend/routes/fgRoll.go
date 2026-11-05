package routes

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"backend/model"
	"backend/service"

	"github.com/go-chi/chi/v5"
)

func parseDateRangeFromQuery(r *http.Request, dashSvc service.DashboardService) (time.Time, time.Time, error) {
	q := r.URL.Query()
	dariStr := strings.TrimSpace(q.Get("dari_tanggal"))
	sampaiStr := strings.TrimSpace(q.Get("sampai_tanggal"))

	if dariStr == "" {
		dariStr = strings.TrimSpace(q.Get("startDate"))
	}
	if sampaiStr == "" {
		sampaiStr = strings.TrimSpace(q.Get("endDate"))
	}

	if dariStr == "" || sampaiStr == "" {
		defStart, defEnd := dashSvc.GetDefaultDateRange()
		if dariStr == "" {
			dariStr = defStart.Format("2006-01-02")
		}
		if sampaiStr == "" {
			sampaiStr = defEnd.Format("2006-01-02")
		}
	}

	start, err1 := time.Parse("2006-01-02", dariStr)
	end, err2 := time.Parse("2006-01-02", sampaiStr)
	if err1 != nil || err2 != nil {
		return time.Time{}, time.Time{}, fmt.Errorf("format tanggal salah. Gunakan YYYY-MM-DD")
	}

	return start, end, nil
}

// RegisterFGRollRoutes mendaftarkan endpoint Finished Goods Roll
func RegisterFGRollRoutes(r chi.Router, fgRollSvc service.FGRollService, dashSvc service.DashboardService) {
	getFilteredData := func(r *http.Request) ([]model.InventoryFGRoll, time.Time, time.Time, error) {
		start, end, err := parseDateRangeFromQuery(r, dashSvc)
		if err != nil {
			return nil, time.Time{}, time.Time{}, err
		}

		force := r.URL.Query().Get("force") == "true" || r.URL.Query().Get("refresh") == "true"
		data, _, err := fgRollSvc.GetFGRoll(r.Context(), start, end, force)
		if err != nil {
			return nil, time.Time{}, time.Time{}, err
		}

		q := r.URL.Query()
		filtered := fgRollSvc.FilterFGRoll(data, q["produk[]"], q["pm[]"], q["grammature[]"])
		return filtered, start, end, nil
	}

	// GET /fg-roll
	r.Get("/fg-roll", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		data, start, end, err := getFilteredData(r)
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
			return
		}

		capTon := fgRollSvc.GetWarehouseCapacity(r.Context(), "FG Roll")
		if capTon <= 0 {
			capTon = 5000.0
		}
		FGRollCapacityTon := capTon
		const FGRollCapacityRpJt = 25000.0

		// Batasi perhitungan end stock warehouse util hanya pada tanggal = end date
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

		var totalEndKg float64
		var totalEndRp float64
		for _, row := range data {
			if row.Tanggal.Valid && row.Tanggal.Time.Format("2006-01-02") == targetDateStr {
				totalEndKg += row.EndStock.Float64
				totalEndRp += row.EndStockRp.Float64
			}
		}
		totalEndTon := totalEndKg / 1000.0
		totalEndRpJt := totalEndRp / 1_000_000.0
		utilPct := 0.0
		if FGRollCapacityTon > 0 {
			utilPct = (totalEndTon / FGRollCapacityTon) * 100.0
		}
		status := "Normal"
		if utilPct >= 100 {
			status = "Overcapacity"
		} else if utilPct >= 90 {
			status = "Warning"
		}
		warehouseUtil := map[string]interface{}{
			"tipe":             "FG Roll",
			"targetDate":       targetDateStr,
			"maxCapacityTon":   FGRollCapacityTon,
			"maxCapacityRpJt":  FGRollCapacityRpJt,
			"totalEndStockTon": totalEndTon,
			"totalEndStockRp":  totalEndRpJt,
			"utilizationPct":   utilPct,
			"status":           status,
		}

		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":        "success",
			"total":         len(data),
			"startDate":     start.Format("2006-01-02"),
			"endDate":       end.Format("2006-01-02"),
			"warehouseUtil": warehouseUtil,
			"data":          data,
		})
	})

	// GET /fg-roll/summary
	r.Get("/fg-roll/summary", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		data, start, end, err := getFilteredData(r)
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
			return
		}

		summary := fgRollSvc.GetFGRollSummary(data, start, end)
		json.NewEncoder(w).Encode(summary)
	})

	// GET /fg-roll/charts
	r.Get("/fg-roll/charts", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		data, start, end, err := getFilteredData(r)
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
			return
		}

		charts := fgRollSvc.GetFGRollCharts(data, start, end)
		json.NewEncoder(w).Encode(charts)
	})

	// GET /fg-roll/table
	r.Get("/fg-roll/table", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		data, start, end, err := getFilteredData(r)
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
			return
		}

		q := r.URL.Query()
		search := strings.ToLower(strings.TrimSpace(q.Get("search")))
		sortBy := strings.TrimSpace(q.Get("sort_by"))
		sortDir := strings.TrimSpace(q.Get("sort_dir"))

		pageNum := 1
		limitNum := 50
		if v := q.Get("page"); v != "" {
			fmt.Sscanf(v, "%d", &pageNum)
		}
		if v := q.Get("limit"); v != "" {
			fmt.Sscanf(v, "%d", &limitNum)
		}

		table := fgRollSvc.GetFGRollTable(data, start, end, search, sortBy, sortDir, pageNum, limitNum)
		json.NewEncoder(w).Encode(table)
	})
}
