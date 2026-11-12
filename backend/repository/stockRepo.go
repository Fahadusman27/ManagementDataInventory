package repository

import (
	"context"
	"database/sql"
	"fmt"
	"strconv"
	"strings"
	"sync"
	"time"

	"backend/model"
)

// Mutex untuk memastikan eksekusi dbo.P_StockBarang terisolasi secara konkurensi (request queue).
// Alasan: Stored procedure menggunakan global temporary table ##Item.
var spStockBarangMutex sync.Mutex

type StockRepository interface {
	GetStockByType(ctx context.Context, tipe, startDate, endDate string) (*model.StockResult, error)
	GetStockBarang(ctx context.Context, dariTanggal, sampaiTanggal time.Time, tipe string) ([]model.StockBarang, error)
	GetWarehouseCapacity(ctx context.Context, tipe string) (float64, error)
}

type stockRepository struct {
	db *sql.DB
}

func NewStockRepository(db *sql.DB) StockRepository {
	return &stockRepository{db: db}
}

func (r *stockRepository) GetStockByType(ctx context.Context, tipe, startDate, endDate string) (*model.StockResult, error) {
	upperType := strings.ToUpper(strings.TrimSpace(tipe))
	categoryName, allowed := model.AllowedStockTypes[upperType]
	if !allowed {
		return nil, fmt.Errorf("tipe '%s' tidak valid. Tipe yang diizinkan: B, P, A, R, S, K", tipe)
	}

	// 🔒 Mutex lock: amankan konkurensi tabel ##Item di SQL Server
	spStockBarangMutex.Lock()
	defer spStockBarangMutex.Unlock()

	query := `EXEC dbo.P_StockBarang @@DariTanggal = @p1, @@SampaiTanggal = @p2, @@Tipe = @p3, @@Display = 'Web'`
	rows, err := r.db.QueryContext(ctx, query,
		sql.Named("p1", startDate),
		sql.Named("p2", endDate),
		sql.Named("p3", upperType),
	)
	if err != nil {
		return nil, fmt.Errorf("gagal mengeksekusi dbo.P_StockBarang: %w", err)
	}
	defer rows.Close()

	result := &model.StockResult{
		Type:         upperType,
		CategoryName: categoryName,
		StartDate:    startDate,
		EndDate:      endDate,
	}

	if upperType == "K" {
		// Kasus khusus Chemical (Tipe K): SP mengembalikan 2 result set
		firstSet, _, err := scanRowsToMaps(rows)
		if err != nil {
			return nil, fmt.Errorf("gagal membaca recordset 0 chemical: %w", err)
		}
		result.OverOneYearAlerts = firstSet

		if rows.NextResultSet() {
			secondSet, cols, err := scanRowsToMaps(rows)
			if err != nil {
				return nil, fmt.Errorf("gagal membaca recordset 1 chemical: %w", err)
			}
			result.Columns = cols
			result.Data = secondSet
			result.Total = len(secondSet)
		} else {
			result.Data = firstSet
			result.Total = len(firstSet)
		}
	} else {
		// Tipe Standar (B, P, A, R, S)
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

func (r *stockRepository) GetStockBarang(ctx context.Context, dariTanggal, sampaiTanggal time.Time, tipe string) ([]model.StockBarang, error) {
	res, err := r.GetStockByType(ctx, tipe, dariTanggal.Format("2006-01-02"), sampaiTanggal.Format("2006-01-02"))
	if err != nil {
		return nil, err
	}

	var results []model.StockBarang
	for _, row := range res.Data {
		var s model.StockBarang

		if v, ok := row["ItemID"]; ok && v != nil {
			s.ItemID = sql.NullString{String: toStr(v), Valid: true}
		} else if v, ok := row["KdBrg"]; ok && v != nil {
			s.ItemID = sql.NullString{String: toStr(v), Valid: true}
		}

		if v, ok := row["Nama"]; ok && v != nil {
			s.Nama = sql.NullString{String: toStr(v), Valid: true}
		} else if v, ok := row["NmBrg"]; ok && v != nil {
			s.Nama = sql.NullString{String: toStr(v), Valid: true}
		}

		if v, ok := row["Tipe"]; ok && v != nil {
			s.Tipe = sql.NullString{String: toStr(v), Valid: true}
		}
		if v, ok := row["GroupPPIC"]; ok && v != nil {
			s.GroupPPIC = sql.NullString{String: toStr(v), Valid: true}
		}
		if v, ok := row["DeptID_SPPB"]; ok && v != nil {
			s.DeptID_SPPB = sql.NullString{String: toStr(v), Valid: true}
		}
		if v, ok := row["DeptID_SPI"]; ok && v != nil {
			s.DeptID_SPI = sql.NullString{String: toStr(v), Valid: true}
		}

		if v, ok := row["Unit"]; ok && v != nil {
			s.Unit = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		} else if v, ok := row["AkhirUnit"]; ok && v != nil {
			s.Unit = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		} else if v, ok := row["SaldoAkhir"]; ok && v != nil {
			s.Unit = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		}

		if v, ok := row["Rupiah"]; ok && v != nil {
			s.Rupiah = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		} else if v, ok := row["AkhirRupiah"]; ok && v != nil {
			s.Rupiah = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		}

		if v, ok := row["UsiaStock"]; ok && v != nil {
			s.UsiaStock = sql.NullString{String: toStr(v), Valid: true}
		} else if v, ok := row["Aging"]; ok && v != nil {
			s.UsiaStock = sql.NullString{String: toStr(v), Valid: true}
		}

		if v, ok := row["DeptPemakai"]; ok && v != nil {
			s.DeptPemakai = sql.NullString{String: toStr(v), Valid: true}
		}
		if v, ok := row["SubDeptPemakai"]; ok && v != nil {
			s.SubDeptPemakai = sql.NullString{String: toStr(v), Valid: true}
		}

		if v, ok := row["Tanggal"]; ok && v != nil {
			if t, ok := v.(time.Time); ok {
				s.Tanggal = sql.NullTime{Time: t, Valid: true}
			} else if t, err := time.Parse("2006-01-02", toStr(v)); err == nil {
				s.Tanggal = sql.NullTime{Time: t, Valid: true}
			}
		}
		if !s.Tanggal.Valid {
			s.Tanggal = sql.NullTime{Time: sampaiTanggal, Valid: true}
		}

		results = append(results, s)
	}

	return results, nil
}

func scanRowsToMaps(rows *sql.Rows) ([]map[string]interface{}, []string, error) {
	cols, err := rows.Columns()
	if err != nil {
		return nil, nil, err
	}

	colCount := len(cols)
	var records []map[string]interface{}

	for rows.Next() {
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
				rowMap[colName] = string(v)
			case time.Time:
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

func toFloat(val interface{}) float64 {
	if val == nil {
		return 0
	}
	switch v := val.(type) {
	case float64:
		return v
	case float32:
		return float64(v)
	case int:
		return float64(v)
	case int64:
		return float64(v)
	case []byte:
		f, _ := strconv.ParseFloat(string(v), 64)
		return f
	case string:
		f, _ := strconv.ParseFloat(v, 64)
		return f
	default:
		f, _ := strconv.ParseFloat(fmt.Sprint(v), 64)
		return f
	}
}

func toStr(val interface{}) string {
	if val == nil {
		return ""
	}
	switch v := val.(type) {
	case []byte:
		return string(v)
	default:
		return fmt.Sprint(v)
	}
}

// GetWarehouseCapacity mengambil kapasitas gudang dari tabel t_WRHCapacity berdasarkan Tipe
func (r *stockRepository) GetWarehouseCapacity(ctx context.Context, tipe string) (float64, error) {
	targetType := strings.TrimSpace(tipe)
	if targetType == "" {
		targetType = "B"
	}

	query := `SELECT ISNULL(SUM(Kapasitas), 0) FROM dbo.t_WRHCapacity WHERE RTRIM(LTRIM(Tipe)) = @p1`
	var raw interface{}
	err := r.db.QueryRowContext(ctx, query, sql.Named("p1", targetType)).Scan(&raw)
	if err != nil {
		// Fallback tanpa skema dbo jika tabel berada pada skema selain dbo
		fallbackQuery := `SELECT ISNULL(SUM(Kapasitas), 0) FROM t_WRHCapacity WHERE RTRIM(LTRIM(Tipe)) = @p1`
		errFallback := r.db.QueryRowContext(ctx, fallbackQuery, sql.Named("p1", targetType)).Scan(&raw)
		if errFallback != nil {
			return 0, err
		}
	}

	switch v := raw.(type) {
	case float64:
		return v, nil
	case float32:
		return float64(v), nil
	case int64:
		return float64(v), nil
	case int32:
		return float64(v), nil
	case int:
		return float64(v), nil
	case []byte:
		var f float64
		fmt.Sscanf(string(v), "%f", &f)
		return f, nil
	case string:
		var f float64
		fmt.Sscanf(v, "%f", &f)
		return f, nil
	default:
		return 0, fmt.Errorf("tipe tidak dikenal untuk Kapasitas: %T", raw)
	}
}

