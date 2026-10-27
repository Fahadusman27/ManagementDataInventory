package routes

import (
	"encoding/json"
	"net/http"

	"backend/service"

	"github.com/go-chi/chi/v5"
)

// RegisterDashboardRoutes mendaftarkan endpoint ringkasan analitik overview dashboard
func RegisterDashboardRoutes(r chi.Router, dashSvc service.DashboardService) {
	r.Get("/dashboard-summary", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		start, end, err := parseDateRangeFromQuery(r, dashSvc)
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]string{
				"status": "error",
				"error":  "Format tanggal salah. Gunakan format YYYY-MM-DD",
			})
			return
		}

		force := r.URL.Query().Get("force") == "true" || r.URL.Query().Get("refresh") == "true"
		summary, fromCache, err := dashSvc.GetDashboardSummary(r.Context(), start, end, force)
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
			"data":   summary,
		})
	})
}
