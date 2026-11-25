package handler

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"backend/middleware"
	"backend/pkg/logger"
	"backend/pkg/response"
	"backend/service"
)

type badRequestError struct {
	msg string
}

func (e badRequestError) Error() string { return e.msg }

type rateLimitError struct {
	msg string
}

func (e rateLimitError) Error() string { return e.msg }

// ParseDateRange membaca dan memvalidasi parameter rentang tanggal dari query string (maks 366 hari).
func ParseDateRange(r *http.Request, dashSvc service.DashboardService) (time.Time, time.Time, error) {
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
		return time.Time{}, time.Time{}, badRequestError{"format tanggal salah. Gunakan YYYY-MM-DD"}
	}
	if end.Before(start) {
		return time.Time{}, time.Time{}, badRequestError{"sampai_tanggal tidak boleh lebih awal dari dari_tanggal"}
	}
	if end.Sub(start) > 366*24*time.Hour {
		return time.Time{}, time.Time{}, badRequestError{"rentang tanggal maksimal adalah 366 hari"}
	}

	return start, end, nil
}

func isForceRefreshRequested(r *http.Request) bool {
	q := r.URL.Query()
	return q.Get("force") == "true" || q.Get("refresh") == "true"
}

func allowForceRefresh(r *http.Request, limiter *middleware.RateLimiter) bool {
	if limiter == nil {
		return true
	}
	key := "refresh:" + middleware.ClientIP(r)
	if u := middleware.GetUserFromContext(r.Context()); u != nil && u.NomorID != "" {
		key = "refresh:" + u.NomorID
	}
	return limiter.Allow(key)
}

func writeCacheHeader(w http.ResponseWriter, fromCache bool) {
	if fromCache {
		w.Header().Set("X-Cache", "HIT")
		return
	}
	w.Header().Set("X-Cache", "MISS")
}

func writeHandlerError(w http.ResponseWriter, err error, contextMsg string) {
	var badReq badRequestError
	var rlErr rateLimitError
	switch {
	case errors.As(err, &badReq):
		response.JSON(w, http.StatusBadRequest, map[string]string{"status": "error", "error": badReq.msg})
	case errors.As(err, &rlErr):
		response.JSON(w, http.StatusTooManyRequests, map[string]string{"status": "error", "error": rlErr.msg})
	default:
		logger.LogError("%s: %v", contextMsg, err)
		response.JSON(w, http.StatusInternalServerError, map[string]string{"status": "error", "error": contextMsg})
	}
}

func isSecureCookie(r *http.Request, mode string) bool {
	switch strings.ToLower(strings.TrimSpace(mode)) {
	case "true", "1", "yes":
		return true
	case "false", "0", "no":
		return false
	default:
		if r.TLS != nil {
			return true
		}
		return strings.EqualFold(strings.TrimSpace(r.Header.Get("X-Forwarded-Proto")), "https")
	}
}
