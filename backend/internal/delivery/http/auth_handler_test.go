package http

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"backend/pkg/cache"

	_ "github.com/denisenkom/go-mssqldb"
)

func TestHandleLoginWithDB(t *testing.T) {
	dsn := "sqlserver://sa:maumere123@172.16.1.11:1433?database=adi_persons&encrypt=disable"
	db, err := sql.Open("sqlserver", dsn)
	if err != nil {
		t.Fatalf("Failed to connect to DB: %v", err)
	}
	defer db.Close()

	handler := &InventoryHandler{
		db:       db,
		cache:    cache.NewMemoryCache(0),
		inFlight: make(map[string]*flightCall),
	}

	// 1. Test case: Akun salah / tidak ada
	t.Run("Invalid Credentials", func(t *testing.T) {
		body, _ := json.Marshal(LoginRequest{
			NomorID:  "NON_EXISTING_ID",
			Password: "WRONG_PASS",
		})
		req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(body))
		rec := httptest.NewRecorder()

		handler.HandleLogin(rec, req)

		if rec.Code != http.StatusUnauthorized {
			t.Errorf("Expected 401 Unauthorized, got %d. Body: %s", rec.Code, rec.Body.String())
		}
	})

	// 2. Test case: Login user non-PPIC (harus ditolak dengan 403 Forbidden)
	t.Run("Non-PPIC Department Rejection", func(t *testing.T) {
		// Cari 1 user non-PPIC dari db
		var nonPPICID, nonPPICPass, nonPPICDept string
		err := db.QueryRow(`
			SELECT TOP 1 RTRIM(LTRIM(NomorID)), RTRIM(LTRIM(Password)), RTRIM(LTRIM(KodeDepartemen))
			FROM adi_persons.dbo.Karyawan_copy1
			WHERE UPPER(KodeDepartemen) != 'PPIC' AND Password IS NOT NULL AND LEN(Password) > 0
		`).Scan(&nonPPICID, &nonPPICPass, &nonPPICDept)

		if err != nil {
			t.Skipf("No non-PPIC user found: %v", err)
			return
		}

		body, _ := json.Marshal(LoginRequest{
			NomorID:  nonPPICID,
			Password: nonPPICPass,
		})
		req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(body))
		rec := httptest.NewRecorder()

		handler.HandleLogin(rec, req)

		if rec.Code != http.StatusForbidden {
			t.Errorf("Expected 403 Forbidden for Dept '%s', got %d. Body: %s", nonPPICDept, rec.Code, rec.Body.String())
		} else {
			t.Logf("Successfully blocked non-PPIC user (Dept: %s): %s", nonPPICDept, rec.Body.String())
		}
	})

	// 3. Test case: Login user PPIC valid (hanya kirim nomorID & password, departemen dicek dari DB -> harus 200 OK)
	t.Run("Valid PPIC User", func(t *testing.T) {
		var ppicID, ppicPass string
		err := db.QueryRow(`
			SELECT TOP 1 RTRIM(LTRIM(NomorID)), RTRIM(LTRIM(Password))
			FROM adi_persons.dbo.Karyawan_copy1
			WHERE UPPER(KodeDepartemen) = 'PPIC' AND Password IS NOT NULL AND LEN(Password) > 0
		`).Scan(&ppicID, &ppicPass)

		if err != nil {
			t.Skipf("No PPIC user found: %v", err)
			return
		}

		body, _ := json.Marshal(LoginRequest{
			NomorID:  ppicID,
			Password: ppicPass,
		})
		req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(body))
		rec := httptest.NewRecorder()

		handler.HandleLogin(rec, req)

		if rec.Code != http.StatusOK {
			t.Errorf("Expected 200 OK for PPIC user, got %d. Body: %s", rec.Code, rec.Body.String())
		} else {
			t.Logf("Successfully authenticated PPIC user: %s", rec.Body.String())
		}
	})
}
