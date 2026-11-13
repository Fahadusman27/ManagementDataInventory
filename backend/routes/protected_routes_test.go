package routes_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"backend/config"
	"backend/model"
	"backend/routes"
)

type mockStockService struct{}

func (m *mockStockService) GetStockByType(ctx context.Context, tipe, startDate, endDate string, force bool) (*model.StockResult, bool, error) {
	return &model.StockResult{Type: tipe}, false, nil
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
func (m *mockFGSheeterService) GetWarehouseCapacity(ctx context.Context, tipe string) float64 {
	return 24500.0
}
func (m *mockFGSheeterService) ClearCache() {}

type mockDashboardService struct{}

func (m *mockDashboardService) GetOverviewSummary(ctx context.Context, dariTanggal, sampaiTanggal time.Time) (map[string]interface{}, error) {
	return map[string]interface{}{}, nil
}
func (m *mockDashboardService) GetDefaultDateRange() (time.Time, time.Time) {
	now := time.Now()
	return now.AddDate(0, 0, -7), now
}
func (m *mockDashboardService) WarmAllCaches(ctx context.Context) error {
	return nil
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

	// 1. Valid PPIC Token
	ppicToken, err := config.GenerateToken(secret, config.TokenClaims{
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

	// 2. Non-PPIC Token (e.g. PRODUKSI) -> 403 Forbidden
	nonPpicToken, err := config.GenerateToken(secret, config.TokenClaims{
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

	// 3. Expired Token -> 401 Unauthorized
	expiredToken, err := config.GenerateToken(secret, config.TokenClaims{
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
}
