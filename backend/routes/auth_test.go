package routes_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"backend/model"
	"backend/routes"

	"github.com/go-chi/chi/v5"
)

type mockAuthService struct{}

func (m *mockAuthService) Login(ctx context.Context, req model.LoginRequest) (*model.LoginResponse, int, error) {
	if req.NomorID == "123" && req.Password == "secret" {
		return &model.LoginResponse{
			Status:  "success",
			Message: "Login berhasil",
			Data: &model.UserData{
				NomorID:        "123",
				Nama:           "Test PPIC",
				KodeDepartemen: "PPIC",
			},
			Token: "mock-jwt-token",
		}, 200, nil
	}
	return &model.LoginResponse{
		Status:  "error",
		Message: "Kredensial tidak valid",
	}, 401, nil
}

func TestAuthRoutes_Login(t *testing.T) {
	r := chi.NewRouter()
	routes.RegisterAuthRoutes(r, &mockAuthService{})

	// 1. Success case
	body, _ := json.Marshal(model.LoginRequest{
		NomorID:  "123",
		Password: "secret",
	})
	req := httptest.NewRequest(http.MethodPost, "/auth/login", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("Expected 200 OK, got %d", rec.Code)
	}

	// 2. Failed case
	bodyFail, _ := json.Marshal(model.LoginRequest{
		NomorID:  "wrong",
		Password: "wrong",
	})
	reqFail := httptest.NewRequest(http.MethodPost, "/auth/login", bytes.NewReader(bodyFail))
	recFail := httptest.NewRecorder()
	r.ServeHTTP(recFail, reqFail)

	if recFail.Code != http.StatusUnauthorized {
		t.Fatalf("Expected 401 Unauthorized, got %d", recFail.Code)
	}
}
