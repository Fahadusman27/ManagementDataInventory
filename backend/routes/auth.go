package routes

import (
	"encoding/json"
	"net/http"

	"backend/model"
	"backend/service"

	"github.com/go-chi/chi/v5"
)

// RegisterAuthRoutes mendaftarkan endpoint rute otentikasi
func RegisterAuthRoutes(r chi.Router, authSvc service.AuthService) {
	loginHandler := func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		var req model.LoginRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(model.LoginResponse{
				Status:  "error",
				Message: "Format payload JSON login tidak valid.",
			})
			return
		}

		resp, statusCode, _ := authSvc.Login(r.Context(), req)
		w.WriteHeader(statusCode)
		json.NewEncoder(w).Encode(resp)
	}

	r.Post("/auth/login", loginHandler)
	r.Post("/login", loginHandler)
}
