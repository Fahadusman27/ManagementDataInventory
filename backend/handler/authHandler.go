package handler

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"time"

	"backend/middleware"
	"backend/model"
	"backend/pkg/crypto"
	"backend/pkg/logger"
	"backend/pkg/response"
	"backend/service"
)

// AuthHandler menangani protokol HTTP untuk autentikasi login, profil sesi cookie, dan logout.
type AuthHandler struct {
	authSvc      service.AuthService
	revStore     *middleware.TokenRevocationStore
	loginLimiter *middleware.RateLimiter
	cookieKey    []byte
	cookieSecure string
}

func NewAuthHandler(
	authSvc service.AuthService,
	revStore *middleware.TokenRevocationStore,
	loginLimiter *middleware.RateLimiter,
	cookieKey []byte,
	cookieSecure string,
) *AuthHandler {
	if loginLimiter == nil {
		loginLimiter = middleware.NewRateLimiter(10, 1*time.Minute)
	}
	return &AuthHandler{
		authSvc:      authSvc,
		revStore:     revStore,
		loginLimiter: loginLimiter,
		cookieKey:    cookieKey,
		cookieSecure: cookieSecure,
	}
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	ip := middleware.ClientIP(r)
	ipKey := "ip:" + ip
	if h.loginLimiter.IsLimited(ipKey) {
		response.JSON(w, http.StatusTooManyRequests, model.LoginResponse{
			Status:  "error",
			Message: "Terlalu banyak percobaan login. Silakan tunggu 1 menit lalu coba lagi.",
		})
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	var req model.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		h.loginLimiter.RecordFailure(ipKey)
		response.JSON(w, http.StatusBadRequest, model.LoginResponse{
			Status:  "error",
			Message: "Format payload JSON login tidak valid.",
		})
		return
	}

	idKey := "id:" + ip + ":" + strings.ToLower(strings.TrimSpace(req.NomorID))
	if h.loginLimiter.IsLimited(idKey) {
		response.JSON(w, http.StatusTooManyRequests, model.LoginResponse{
			Status:  "error",
			Message: "Terlalu banyak percobaan login untuk ID ini. Silakan tunggu 1 menit.",
		})
		return
	}

	result, err := h.authSvc.Login(r.Context(), req)
	if err != nil {
		h.loginLimiter.RecordFailure(ipKey)
		if strings.TrimSpace(req.NomorID) != "" {
			h.loginLimiter.RecordFailure(idKey)
		}

		statusCode := http.StatusInternalServerError
		switch {
		case errors.Is(err, service.ErrValidation):
			statusCode = http.StatusBadRequest
		case errors.Is(err, service.ErrInvalidCredentials):
			statusCode = http.StatusUnauthorized
		case errors.Is(err, service.ErrForbiddenDepartment):
			statusCode = http.StatusForbidden
		}

		response.JSON(w, statusCode, model.LoginResponse{
			Status:  "error",
			Message: err.Error(),
		})
		return
	}

	h.loginLimiter.Reset(ipKey)
	h.loginLimiter.Reset(idKey)

	if len(h.cookieKey) == 32 && result.Token != "" {
		cookiePayload := model.SessionCookiePayload{
			Token: result.Token,
			Data:  result.User,
		}
		encryptedCookie, err := crypto.EncryptCookieValue(h.cookieKey, cookiePayload)
		if err != nil {
			logger.LogError("Gagal mengenkripsi session cookie: %v", err)
			response.JSON(w, http.StatusInternalServerError, model.LoginResponse{
				Status:  "error",
				Message: "Gagal membuat cookie sesi terenkripsi.",
			})
			return
		}
		http.SetCookie(w, &http.Cookie{
			Name:     middleware.SessionCookieName,
			Value:    encryptedCookie,
			Path:     "/",
			HttpOnly: true,
			SameSite: http.SameSiteLaxMode,
			Secure:   isSecureCookie(r, h.cookieSecure),
			MaxAge:   86400,
		})
	}

	// JSON response login hanya mengembalikan status & message (tanpa data dan token)
	response.JSON(w, http.StatusOK, model.LoginResponse{
		Status:  "success",
		Message: result.Message,
	})
}

func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetClaimsFromContext(r.Context())
	rawToken := middleware.GetRawTokenFromContext(r.Context())
	if h.revStore != nil {
		h.revStore.Revoke(claims, rawToken)
	}
	http.SetCookie(w, &http.Cookie{
		Name:     middleware.SessionCookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Secure:   isSecureCookie(r, h.cookieSecure),
		MaxAge:   -1,
		Expires:  time.Unix(0, 0),
	})
	response.JSON(w, http.StatusOK, map[string]string{
		"status":  "success",
		"message": "Logout berhasil. Sesi token dan cookie telah dicabut.",
	})
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	userData := middleware.GetSessionUserDataFromContext(r.Context())
	if userData == nil {
		response.JSON(w, http.StatusUnauthorized, map[string]string{
			"status":  "error",
			"message": "Sesi pengguna tidak ditemukan.",
		})
		return
	}
	response.JSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   userData,
	})
}
