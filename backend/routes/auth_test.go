package routes_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"backend/handler"
	"backend/middleware"
	"backend/model"
	"backend/pkg/crypto"
	"backend/routes"
	"backend/service"

	"github.com/go-chi/chi/v5"
)

type mockAuthService struct{}

func (m *mockAuthService) Login(ctx context.Context, req model.LoginRequest) (*model.AuthLoginResult, error) {
	if req.NomorID == "123" && req.Password == "secret" {
		return &model.AuthLoginResult{
			Message: "Login berhasil",
			User: model.UserData{
				NomorID:        "123",
				Nama:           "Test PPIC",
				KodeDepartemen: "PPIC",
			},
			Token: "mock-jwt-token",
		}, nil
	}
	return nil, service.NewDomainError(service.ErrInvalidCredentials, "Kredensial tidak valid", nil)
}

func TestAuthRoutes_Login(t *testing.T) {
	cookieKey, err := crypto.DeriveAESKey("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "test-cookie")
	if err != nil {
		t.Fatalf("Failed to derive cookie key: %v", err)
	}

	r := chi.NewRouter()
	authH := handler.NewAuthHandler(&mockAuthService{}, nil, nil, cookieKey, "false")
	routes.RegisterAuthPublicRoutes(r, authH)

	// 1. Success case: cookie terenkripsi di-set, JSON response tidak berisi data maupun token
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

	var respMap map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &respMap); err != nil {
		t.Fatalf("Failed to unmarshal login response: %v", err)
	}
	if _, hasData := respMap["data"]; hasData {
		t.Fatalf("Expected JSON login response NOT to contain 'data', got: %s", rec.Body.String())
	}
	if _, hasToken := respMap["token"]; hasToken {
		t.Fatalf("Expected JSON login response NOT to contain 'token', got: %s", rec.Body.String())
	}

	cookies := rec.Result().Cookies()
	var sessionCookie *http.Cookie
	for _, c := range cookies {
		if c.Name == middleware.SessionCookieName {
			sessionCookie = c
			break
		}
	}
	if sessionCookie == nil {
		t.Fatalf("Expected %s cookie to be set", middleware.SessionCookieName)
	}
	if !sessionCookie.HttpOnly {
		t.Fatalf("Expected %s cookie to be HttpOnly", middleware.SessionCookieName)
	}
	if strings.Contains(sessionCookie.Value, "mock-jwt-token") || strings.Contains(sessionCookie.Value, "Test PPIC") {
		t.Fatalf("Expected session cookie to be encrypted, not plaintext")
	}

	var cookiePayload model.SessionCookiePayload
	if err := crypto.DecryptCookieValue(cookieKey, sessionCookie.Value, &cookiePayload); err != nil {
		t.Fatalf("Failed to decrypt session cookie: %v", err)
	}
	if cookiePayload.Token != "mock-jwt-token" || cookiePayload.Data.NomorID != "123" || cookiePayload.Data.Nama != "Test PPIC" {
		t.Fatalf("Unexpected decrypted cookie payload: %+v", cookiePayload)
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

	// 3. Rate limit triggered after repeated failures
	for i := 0; i < 10; i++ {
		reqRL := httptest.NewRequest(http.MethodPost, "/auth/login", bytes.NewReader(bodyFail))
		reqRL.RemoteAddr = "203.0.113.10:12345"
		recRL := httptest.NewRecorder()
		r.ServeHTTP(recRL, reqRL)
	}
	reqBlocked := httptest.NewRequest(http.MethodPost, "/auth/login", bytes.NewReader(bodyFail))
	reqBlocked.RemoteAddr = "203.0.113.10:12345"
	recBlocked := httptest.NewRecorder()
	r.ServeHTTP(recBlocked, reqBlocked)
	if recBlocked.Code != http.StatusTooManyRequests {
		t.Fatalf("Expected 429 Too Many Requests after repeated failures, got %d", recBlocked.Code)
	}
}
