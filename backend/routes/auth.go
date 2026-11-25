package routes

import (
	"backend/handler"

	"github.com/go-chi/chi/v5"
)

// RegisterAuthPublicRoutes memetakan endpoint autentikasi publik ke AuthHandler.
func RegisterAuthPublicRoutes(r chi.Router, h *handler.AuthHandler) {
	r.Post("/auth/login", h.Login)
	r.Post("/login", h.Login)
}

// RegisterAuthProtectedRoutes memetakan endpoint autentikasi terproteksi ke AuthHandler.
func RegisterAuthProtectedRoutes(r chi.Router, h *handler.AuthHandler) {
	r.Get("/auth/me", h.Me)
	r.Post("/auth/logout", h.Logout)
}
