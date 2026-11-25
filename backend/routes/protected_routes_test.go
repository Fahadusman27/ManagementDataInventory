package routes_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"backend/config"
	"backend/middleware"
	"backend/model"
	"backend/pkg/crypto"
	"backend/pkg/token"
	"backend/routes"
	"backend/service"
)

type mockStockService struct{}

func (m *mockStockService) GetStockByType(ctx context.Context, tipe, startDate, endDate string, force bool) (*model.StockResult, bool, error) {
	return &model.StockResult{Type: tipe}, false, nil
}
func (m *mockStockService) BuildStockDashboard(ctx context.Context, tipe, startDate, endDate string, force, expiredOnly bool) (*model.StockDashboardResponse, bool, error) {
	return &model.StockDashboardResponse{
		Status:    "success",
		Type:      tipe,
		StartDate: startDate,
		EndDate:   endDate,
		Data:      []map[string]interface{}{},
	}, false, nil
}
func (m *mockStockService) GetStockBarang(ctx context.Context, dariTanggal, sampaiTanggal time.Time, tipe string, force bool) ([]model.StockBarang, bool, error) {
	return []model.StockBarang{}, false, nil
}
func (m *mockStockService) GetWarehouseCapacity(ctx context.Context, tipe string) float64 {
	return 24500.0
}
func (m *mockStockService) ClearCache() {}

type mockFGRollService struct{}

func (m *mockFGRollService) GetFGRoll(ctx context.Context, dariTanggal, sampaiTanggal time.Time, force bool) ([]model.InventoryFGRoll, bool, error) {
	return []model.InventoryFGRoll{}, false, nil
}
func (m *mockFGRollService) FilterFGRoll(data []model.InventoryFGRoll, produk, pm, grammature []string) []model.InventoryFGRoll {
	return data
}
func (m *mockFGRollService) BuildFGRollDashboard(ctx context.Context, data []model.InventoryFGRoll, start, end time.Time) map[string]interface{} {
	return map[string]interface{}{"status": "success", "data": data}
}
func (m *mockFGRollService) GetFGRollSummary(data []model.InventoryFGRoll, start, end time.Time) map[string]interface{} {
	return map[string]interface{}{}
}
func (m *mockFGRollService) GetFGRollCharts(data []model.InventoryFGRoll, start, end time.Time) map[string]interface{} {
	return map[string]interface{}{}
}
func (m *mockFGRollService) GetFGRollTable(data []model.InventoryFGRoll, start, end time.Time, search, sortBy, sortDir string, pageNum, limitNum int) map[string]interface{} {
	return map[string]interface{}{}
}
func (m *mockFGRollService) GetWarehouseCapacity(ctx context.Context, tipe string) float64 {
	return 24500.0
}
func (m *mockFGRollService) ClearCache() {}

type mockFGSheeterService struct{}

func (m *mockFGSheeterService) GetFGSheeter(ctx context.Context, dariTanggal, sampaiTanggal time.Time, force bool) ([]model.InventoryFGSheeter, bool, error) {
	return []model.InventoryFGSheeter{}, false, nil
}
func (m *mockFGSheeterService) BuildFGSheeterDashboard(ctx context.Context, start, end time.Time, force bool) (map[string]interface{}, bool, error) {
	return map[string]interface{}{"status": "success", "data": []model.InventoryFGSheeter{}}, false, nil
}
func (m *mockFGSheeterService) GetWarehouseCapacity(ctx context.Context, tipe string) float64 {
	return 24500.0
}
func (m *mockFGSheeterService) ClearCache() {}

type mockDashboardService struct{}

func (m *mockDashboardService) GetDefaultDateRange() (time.Time, time.Time) {
	now := time.Now()
	return now.AddDate(0, 0, -7), now
}
func (m *mockDashboardService) StartCacheWarmer(interval time.Duration) {}

func setupTestRouter(secret string) http.Handler {
	cfg := &config.Config{
		JWTSecret: secret,
	}
	return routes.InitRouter(
		cfg,
		&mockAuthService{},
		&mockStockService{},
		&mockFGRollService{},
		&mockFGSheeterService{},
		&mockDashboardService{},
	)
}

func TestProtectedRoutes_Unauthenticated(t *testing.T) {
	secret := "test-secret-key-1234567890123456"
	router := setupTestRouter(secret)

	tests := []struct {
		name           string
		method         string
		path           string
		expectedStatus int
	}{
		{"Public Root", http.MethodGet, "/", http.StatusOK},
		{"Public Health", http.MethodGet, "/health", http.StatusOK},
		{"Public Robots", http.MethodGet, "/robots.txt", http.StatusOK},
		{"Protected Stock without Token", http.MethodGet, "/api/v1/stock/b", http.StatusUnauthorized},
		{"Protected FG-Roll without Token", http.MethodGet, "/api/v1/fg-roll", http.StatusUnauthorized},
		{"Protected FG-Sheeter without Token", http.MethodGet, "/api/v1/fg-sheeter", http.StatusUnauthorized},
		{"Protected Cache Clear without Token", http.MethodPost, "/api/v1/cache/clear", http.StatusUnauthorized},
		{"Legacy API Stock without Token", http.MethodGet, "/api/stock/b", http.StatusUnauthorized},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(tc.method, tc.path, nil)
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, req)

			if rec.Code != tc.expectedStatus {
				t.Errorf("[%s] Expected status %d, got %d", tc.name, tc.expectedStatus, rec.Code)
			}
		})
	}
}

func TestProtectedRoutes_WithToken(t *testing.T) {
	secret := "test-secret-key-1234567890123456"
	router := setupTestRouter(secret)

	ppicToken, err := token.GenerateToken(secret, token.Claims{
		NomorID:    "123",
		Nama:       "User PPIC",
		Departemen: "PPIC",
		ExpiresAt:  time.Now().Add(1 * time.Hour).Unix(),
	})
	if err != nil {
		t.Fatalf("Failed to generate token: %v", err)
	}

	req := httptest.NewRequest(http.MethodGet, "/api/v1/stock/b?startDate=2026-11-01&endDate=2026-11-13", nil)
	req.Header.Set("Authorization", "Bearer "+ppicToken)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Errorf("Expected 200 OK for valid PPIC token, got %d. Body: %s", rec.Code, rec.Body.String())
	}

	nonPpicToken, err := token.GenerateToken(secret, token.Claims{
		NomorID:    "456",
		Nama:       "User Produksi",
		Departemen: "PRODUKSI",
		ExpiresAt:  time.Now().Add(1 * time.Hour).Unix(),
	})
	if err != nil {
		t.Fatalf("Failed to generate token: %v", err)
	}

	reqForbidden := httptest.NewRequest(http.MethodGet, "/api/v1/stock/b?startDate=2026-11-01&endDate=2026-11-13", nil)
	reqForbidden.Header.Set("Authorization", "Bearer "+nonPpicToken)
	recForbidden := httptest.NewRecorder()
	router.ServeHTTP(recForbidden, reqForbidden)

	if recForbidden.Code != http.StatusForbidden {
		t.Errorf("Expected 403 Forbidden for Non-PPIC token, got %d", recForbidden.Code)
	}

	expiredToken, err := token.GenerateToken(secret, token.Claims{
		NomorID:    "123",
		Nama:       "User PPIC",
		Departemen: "PPIC",
		ExpiresAt:  time.Now().Add(-1 * time.Hour).Unix(),
	})
	if err != nil {
		t.Fatalf("Failed to generate expired token: %v", err)
	}

	reqExpired := httptest.NewRequest(http.MethodGet, "/api/v1/stock/b", nil)
	reqExpired.Header.Set("Authorization", "Bearer "+expiredToken)
	recExpired := httptest.NewRecorder()
	router.ServeHTTP(recExpired, reqExpired)

	if recExpired.Code != http.StatusUnauthorized {
		t.Errorf("Expected 401 Unauthorized for expired token, got %d", recExpired.Code)
	}

	reqWide := httptest.NewRequest(http.MethodGet, "/api/v1/stock/b?startDate=2024-01-01&endDate=2026-11-13", nil)
	reqWide.Header.Set("Authorization", "Bearer "+ppicToken)
	recWide := httptest.NewRecorder()
	router.ServeHTTP(recWide, reqWide)
	if recWide.Code != http.StatusBadRequest {
		t.Errorf("Expected 400 Bad Request for >366 day range, got %d", recWide.Code)
	}

	reqLogout := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
	reqLogout.Header.Set("Authorization", "Bearer "+ppicToken)
	recLogout := httptest.NewRecorder()
	router.ServeHTTP(recLogout, reqLogout)
	if recLogout.Code != http.StatusOK {
		t.Errorf("Expected 200 OK on logout, got %d", recLogout.Code)
	}

	reqAfterLogout := httptest.NewRequest(http.MethodGet, "/api/v1/stock/b?startDate=2026-11-01&endDate=2026-11-13", nil)
	reqAfterLogout.Header.Set("Authorization", "Bearer "+ppicToken)
	recAfterLogout := httptest.NewRecorder()
	router.ServeHTTP(recAfterLogout, reqAfterLogout)
	if recAfterLogout.Code != http.StatusUnauthorized {
		t.Errorf("Expected 401 Unauthorized after logout revocation, got %d", recAfterLogout.Code)
	}
}

type mockJWTAuthService struct {
	secret string
}

func (m *mockJWTAuthService) Login(ctx context.Context, req model.LoginRequest) (*model.AuthLoginResult, error) {
	tok, err := token.GenerateToken(m.secret, token.Claims{
		NomorID:    "999",
		Nama:       "Cookie PPIC",
		Departemen: "PPIC",
		ExpiresAt:  time.Now().Add(1 * time.Hour).Unix(),
	})
	if err != nil {
		return nil, service.NewDomainError(service.ErrInternal, "err", err)
	}
	return &model.AuthLoginResult{
		Message: "Login berhasil",
		User: model.UserData{
			NomorID:        "999",
			Nama:           "Cookie PPIC",
			KodeDepartemen: "PPIC",
		},
		Token: tok,
	}, nil
}

func TestEncryptedCookieAndEncryptedJSONResponses(t *testing.T) {
	secret := "test-secret-key-1234567890123456"
	respHexKey := "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
	cfg := &config.Config{
		JWTSecret:             secret,
		ResponseEncryptionKey: respHexKey,
		CookieSecure:          "false",
	}
	router := routes.InitRouter(
		cfg,
		&mockJWTAuthService{secret: secret},
		&mockStockService{},
		&mockFGRollService{},
		&mockFGSheeterService{},
		&mockDashboardService{},
	)
	respKey, err := crypto.DeriveResponseKey(cfg.ResponseEncryptionKey)
	if err != nil {
		t.Fatalf("Failed to get respKey: %v", err)
	}

	loginBody, _ := json.Marshal(model.LoginRequest{NomorID: "999", Password: "secret"})
	reqLogin := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(loginBody))
	recLogin := httptest.NewRecorder()
	router.ServeHTTP(recLogin, reqLogin)

	if recLogin.Code != http.StatusOK {
		t.Fatalf("Expected 200 OK on login, got %d: %s", recLogin.Code, recLogin.Body.String())
	}

	rawLoginBody := recLogin.Body.String()
	if strings.Contains(rawLoginBody, "Login berhasil") || strings.Contains(rawLoginBody, "Cookie PPIC") || strings.Contains(rawLoginBody, `"status"`) {
		t.Fatalf("Expected login response body to be encrypted, got plaintext: %s", rawLoginBody)
	}

	var envelope struct {
		Encrypted bool   `json:"encrypted"`
		IV        string `json:"iv"`
		Cipher    string `json:"cipher"`
	}
	if err := json.Unmarshal(recLogin.Body.Bytes(), &envelope); err != nil || !envelope.Encrypted {
		t.Fatalf("Expected encrypted envelope, got: %s", rawLoginBody)
	}

	decryptedLoginBytes, err := crypto.DecryptAESGCM(respKey, envelope.IV, envelope.Cipher)
	if err != nil {
		t.Fatalf("Failed to decrypt login response envelope: %v", err)
	}
	var decryptedLogin map[string]any
	if err := json.Unmarshal(decryptedLoginBytes, &decryptedLogin); err != nil {
		t.Fatalf("Failed to parse decrypted login JSON: %v", err)
	}
	if decryptedLogin["status"] != "success" {
		t.Fatalf("Expected status=success inside decrypted login JSON, got %+v", decryptedLogin)
	}
	if _, hasData := decryptedLogin["data"]; hasData {
		t.Fatalf("Decrypted login JSON MUST NOT contain 'data', got: %s", string(decryptedLoginBytes))
	}
	if _, hasToken := decryptedLogin["token"]; hasToken {
		t.Fatalf("Decrypted login JSON MUST NOT contain 'token', got: %s", string(decryptedLoginBytes))
	}

	var sessionCookie *http.Cookie
	for _, c := range recLogin.Result().Cookies() {
		if c.Name == middleware.SessionCookieName {
			sessionCookie = c
			break
		}
	}
	if sessionCookie == nil || !sessionCookie.HttpOnly || sessionCookie.Value == "" {
		t.Fatalf("Expected encrypted HttpOnly session cookie, got %+v", sessionCookie)
	}

	reqMe := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	reqMe.AddCookie(sessionCookie)
	recMe := httptest.NewRecorder()
	router.ServeHTTP(recMe, reqMe)
	if recMe.Code != http.StatusOK {
		t.Fatalf("Expected 200 OK on /auth/me with cookie, got %d: %s", recMe.Code, recMe.Body.String())
	}

	var meEnv struct {
		Encrypted bool   `json:"encrypted"`
		IV        string `json:"iv"`
		Cipher    string `json:"cipher"`
	}
	if err := json.Unmarshal(recMe.Body.Bytes(), &meEnv); err != nil || !meEnv.Encrypted {
		t.Fatalf("Expected encrypted envelope on /auth/me, got: %s", recMe.Body.String())
	}
	mePlain, err := crypto.DecryptAESGCM(respKey, meEnv.IV, meEnv.Cipher)
	if err != nil {
		t.Fatalf("Failed to decrypt /auth/me response: %v", err)
	}
	if !strings.Contains(string(mePlain), "Cookie PPIC") {
		t.Fatalf("Expected decrypted /auth/me to contain user profile, got: %s", string(mePlain))
	}

	reqStock := httptest.NewRequest(http.MethodGet, "/api/v1/stock/b?startDate=2026-11-01&endDate=2026-11-13", nil)
	reqStock.AddCookie(sessionCookie)
	recStock := httptest.NewRecorder()
	router.ServeHTTP(recStock, reqStock)
	if recStock.Code != http.StatusOK {
		t.Fatalf("Expected 200 OK on stock endpoint with cookie, got %d", recStock.Code)
	}
	if strings.Contains(recStock.Body.String(), `"type"`) {
		t.Fatalf("Expected stock JSON response to be encrypted, got plaintext")
	}

	reqLogout := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
	reqLogout.AddCookie(sessionCookie)
	recLogout := httptest.NewRecorder()
	router.ServeHTTP(recLogout, reqLogout)
	if recLogout.Code != http.StatusOK {
		t.Fatalf("Expected 200 OK on logout with cookie, got %d", recLogout.Code)
	}
	var cleared *http.Cookie
	for _, c := range recLogout.Result().Cookies() {
		if c.Name == middleware.SessionCookieName {
			cleared = c
			break
		}
	}
	if cleared == nil || cleared.MaxAge >= 0 {
		t.Fatalf("Expected %s cookie to be cleared on logout, got %+v", middleware.SessionCookieName, cleared)
	}

	reqMeAfter := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	reqMeAfter.AddCookie(sessionCookie)
	recMeAfter := httptest.NewRecorder()
	router.ServeHTTP(recMeAfter, reqMeAfter)
	if recMeAfter.Code != http.StatusUnauthorized {
		t.Fatalf("Expected 401 Unauthorized after logout, got %d", recMeAfter.Code)
	}
	if strings.Contains(recMeAfter.Body.String(), "Token tidak valid") {
		t.Fatalf("Expected 401 JSON response to also be encrypted")
	}
}
