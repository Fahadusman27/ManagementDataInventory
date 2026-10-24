package service

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"sync"
	"time"
)

// Global mutex untuk memastikan eksekusi dbo.P_StockBarang terisolasi secara konkurensi (request queue).
// Alasan: Untuk tipe B, P, A, R, dan S, SP menggunakan global temporary table ##Item.
// Tanpa mutex, request bersamaan dari browser/user lain akan saling menabrak pada ##Item.
var spStockBarangMutex sync.Mutex

// AllowedStockTypes mendefinisikan tipe inventaris yang diizinkan dan nama kategorinya
var AllowedStockTypes = map[string]string{
	"B": "Raw Material",
	"P": "Finishing Material",
	"A": "General Material",
	"R": "Fuel",
	"S": "Spareparts",
	"K": "Chemical",
}

// StockResult merepresentasikan hasil eksekusi P_StockBarang
type StockResult struct {
	Type              string                   `json:"type"`
	CategoryName      string                   `json:"categoryName"`
	StartDate         string                   `json:"startDate"`
	EndDate           string                   `json:"endDate"`
	Total             int                      `json:"total"`
	Columns           []string                 `json:"columns"`
	Data              []map[string]interface{} `json:"data"`
	OverOneYearAlerts []map[string]interface{} `json:"overOneYearAlerts,omitempty"`
}

// GetStockByType mengeksekusi stored procedure dbo.P_StockBarang dengan aturan ketat:
// 1. READ-ONLY OPERATION: Tidak mengubah tabel atau SP apapun di database.
// 2. HARDCODE @@Display = 'Web': Mencegah DELETE/INSERT ke tabel adi_dashboard.dbo.*.
// 3. PARAMETERIZED QUERY: Menggunakan sql.Named / bound parameters.
// 4. REQUEST QUEUE / MUTEX LOCK: Mencegah tabrakan ##Item antar request konkruen.
// 5. DUAL RESULT SET UNTUK TIPE 'K': Menangkap recordset[1] sebagai primary table data dan recordset[0] sebagai overOneYearAlerts.
func GetStockByType(ctx context.Context, db *sql.DB, tipe string, startDate, endDate string) (*StockResult, error) {
	upperType := strings.ToUpper(strings.TrimSpace(tipe))
	categoryName, allowed := AllowedStockTypes[upperType]
	if !allowed {
		return nil, fmt.Errorf("tipe '%s' tidak valid. Tipe yang diizinkan: B, P, A, R, S, K", tipe)
	}

	// 🔒 Mutex lock: hanya 1 eksekusi P_StockBarang dalam satu waktu untuk mengamankan ##Item
	spStockBarangMutex.Lock()
	defer spStockBarangMutex.Unlock()

	// Query parameterized dengan @@Display = 'Web' yang di-hardcode
	query := `EXEC dbo.P_StockBarang @@DariTanggal = @p1, @@SampaiTanggal = @p2, @@Tipe = @p3, @@Display = 'Web'`

	rows, err := db.QueryContext(ctx, query,
		sql.Named("p1", startDate),
		sql.Named("p2", endDate),
		sql.Named("p3", upperType),
	)
	if err != nil {
		return nil, fmt.Errorf("gagal mengeksekusi dbo.P_StockBarang: %w", err)
	}
	defer rows.Close()

	result := &StockResult{
		Type:         upperType,
		CategoryName: categoryName,
		StartDate:    startDate,
		EndDate:      endDate,
	}

	if upperType == "K" {
		// Kasus khusus Tipe K (Chemical):
		// SP mengembalikan 2 result set:
		// recordsets[0]: Filtered items dari #Tampil WHERE Aging = '> 1 Tahun'
		// recordsets[1]: Complete chemical stock per batch/packaging dari #StockChem (Primary Data)
		firstSet, _, err := scanRowsToMaps(rows)
		if err != nil {
			return nil, fmt.Errorf("gagal membaca recordset 0 chemical: %w", err)
		}
		result.OverOneYearAlerts = firstSet

		if rows.NextResultSet() {
			secondSet, cols, err := scanRowsToMaps(rows)
			if err != nil {
				return nil, fmt.Errorf("gagal membaca recordset 1 chemical (#StockChem): %w", err)
			}
			result.Columns = cols
			result.Data = secondSet
			result.Total = len(secondSet)
		} else {
			// Fallback jika hanya 1 result set yang dikembalikan
			result.Data = firstSet
			result.Total = len(firstSet)
		}
	} else {
		// Tipe Standar (B, P, A, R, S): 1 result set
		data, cols, err := scanRowsToMaps(rows)
		if err != nil {
			return nil, fmt.Errorf("gagal membaca data stock %s: %w", upperType, err)
		}
		result.Columns = cols
		result.Data = data
		result.Total = len(data)
	}

	return result, nil
}

// scanRowsToMaps membaca seluruh baris dari *sql.Rows secara dinamis berdasarkan kolom-kolomnya
func scanRowsToMaps(rows *sql.Rows) ([]map[string]interface{}, []string, error) {
	cols, err := rows.Columns()
	if err != nil {
		return nil, nil, err
	}

	colCount := len(cols)
	var records []map[string]interface{}

	for rows.Next() {
		// Siapkan slice of interface{} dan pointers untuk Scan
		scanArgs := make([]interface{}, colCount)
		values := make([]interface{}, colCount)
		for i := range values {
			scanArgs[i] = &values[i]
		}

		if err := rows.Scan(scanArgs...); err != nil {
			return nil, nil, err
		}

		rowMap := make(map[string]interface{}, colCount)
		for i, colName := range cols {
			val := values[i]
			if val == nil {
				rowMap[colName] = nil
				continue
			}

			switch v := val.(type) {
			case []byte:
				// Konversi byte array SQL Server menjadi string
				rowMap[colName] = string(v)
			case time.Time:
				// Format waktu ke YYYY-MM-DD
				rowMap[colName] = v.Format("2006-01-02")
			default:
				rowMap[colName] = v
			}
		}
		records = append(records, rowMap)
	}

	if err := rows.Err(); err != nil {
		return nil, nil, err
	}

	if records == nil {
		records = []map[string]interface{}{}
	}

	return records, cols, nil
}
