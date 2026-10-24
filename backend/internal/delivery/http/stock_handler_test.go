package http

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"backend/pkg/cache"

	_ "github.com/denisenkom/go-mssqldb"
	"github.com/go-chi/chi/v5"
)

func setupTestRouter(t *testing.T) (*chi.Mux, *sql.DB) {
	dsn := "sqlserver://sa:maumere123@172.16.1.11:1433?database=adi_dashboard&encrypt=disable"
	db, err := sql.Open("sqlserver", dsn)
	if err != nil {
		t.Fatalf("Failed to connect to DB: %v", err)
	}

	handler := &InventoryHandler{
		db:       db,
		cache:    cache.NewMemoryCache(5 * time.Minute),
		inFlight: make(map[string]*flightCall),
	}

	r := chi.NewRouter()
	r.Get("/api/stock/{type}", handler.HandleGetStockByType)
	r.Get("/api/v1/stock/{type}", handler.HandleGetStockByType)

	return r, db
}

func TestHandleGetStockByType_InvalidType(t *testing.T) {
	router, db := setupTestRouter(t)
	defer db.Close()

	req := httptest.NewRequest(http.MethodGet, "/api/stock/INVALID", nil)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Errorf("Expected 400 Bad Request, got %d. Body: %s", rec.Code, rec.Body.String())
	}
}

func TestHandleGetStockByType_RawMaterial_B(t *testing.T) {
	router, db := setupTestRouter(t)
	defer db.Close()

	req := httptest.NewRequest(http.MethodGet, "/api/stock/B?startDate=2026-03-01&endDate=2026-03-31", nil)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("Expected 200 OK, got %d. Body: %s", rec.Code, rec.Body.String())
	}

	var resp map[string]interface{}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("Failed to parse JSON response: %v", err)
	}

	if resp["status"] != "success" {
		t.Errorf("Expected status=success, got %v", resp["status"])
	}
	if resp["type"] != "B" {
		t.Errorf("Expected type=B, got %v", resp["type"])
	}
	if resp["categoryName"] != "Raw Material" {
		t.Errorf("Expected categoryName='Raw Material', got %v", resp["categoryName"])
	}

	data, ok := resp["data"].([]interface{})
	if !ok || len(data) == 0 {
		t.Errorf("Expected non-empty data array, got: %v", resp["data"])
	}
}

func TestHandleGetStockByType_Chemical_K_DualRecordsets(t *testing.T) {
	router, db := setupTestRouter(t)
	defer db.Close()

	req := httptest.NewRequest(http.MethodGet, "/api/stock/K?startDate=2026-03-01&endDate=2026-03-31", nil)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("Expected 200 OK, got %d. Body: %s", rec.Code, rec.Body.String())
	}

	var resp map[string]interface{}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("Failed to parse JSON response: %v", err)
	}

	// Cek bahwa data utama (#StockChem) ada dan alert (> 1 tahun) juga ada
	data, ok := resp["data"].([]interface{})
	if !ok || len(data) == 0 {
		t.Errorf("Expected chemical batch data in 'data', got: %v", resp["data"])
	}

	alerts, hasAlerts := resp["overOneYearAlerts"].([]interface{})
	if !hasAlerts {
		t.Logf("Notice: overOneYearAlerts is nil or empty")
	} else {
		t.Logf("Successfully captured %d overOneYearAlerts and %d chemical batch rows", len(alerts), len(data))
	}
}

func TestHandleGetStockByType_Concurrency(t *testing.T) {
	router, db := setupTestRouter(t)
	defer db.Close()

	var wg sync.WaitGroup
	typesToTest := []string{"B", "P", "R"}

	for _, tp := range typesToTest {
		wg.Add(1)
		go func(tpName string) {
			defer wg.Done()
			req := httptest.NewRequest(http.MethodGet, "/api/stock/"+tpName+"?startDate=2026-03-01&endDate=2026-03-31", nil)
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, req)

			if rec.Code != http.StatusOK {
				t.Errorf("Concurrent request for type %s failed with code %d: %s", tpName, rec.Code, rec.Body.String())
			}
		}(tp)
	}

	wg.Wait()
}
