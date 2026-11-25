package repository

import (
	"context"
	"database/sql"
	"fmt"
	"strings"

	"backend/pkg/conv"
)

// queryWarehouseCapacity mengambil kapasitas gudang dari t_WRHCapacity berdasarkan Tipe.
func queryWarehouseCapacity(ctx context.Context, db *sql.DB, tipe, defaultTipe string) (float64, error) {
	targetType := strings.TrimSpace(tipe)
	if targetType == "" {
		targetType = defaultTipe
	}

	query := `SELECT ISNULL(SUM(Kapasitas), 0) FROM dbo.t_WRHCapacity WHERE RTRIM(LTRIM(Tipe)) = @p1`
	var raw interface{}
	err := db.QueryRowContext(ctx, query, sql.Named("p1", targetType)).Scan(&raw)
	if err != nil {
		// Fallback tanpa skema dbo jika tabel berada pada skema selain dbo
		fallbackQuery := `SELECT ISNULL(SUM(Kapasitas), 0) FROM t_WRHCapacity WHERE RTRIM(LTRIM(Tipe)) = @p1`
		if errFallback := db.QueryRowContext(ctx, fallbackQuery, sql.Named("p1", targetType)).Scan(&raw); errFallback != nil {
			return 0, err
		}
	}

	switch raw.(type) {
	case float64, float32, int64, int32, int, []byte, string:
		return conv.ToFloat(raw), nil
	default:
		return 0, fmt.Errorf("tipe tidak dikenal untuk Kapasitas: %T", raw)
	}
}
