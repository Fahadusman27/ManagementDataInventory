package repository

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"

	"backend/model"
)

type FGRollRepository interface {
	GetInventoryFGRoll(ctx context.Context, dariTanggal, sampaiTanggal time.Time) ([]model.InventoryFGRoll, error)
	GetWarehouseCapacity(ctx context.Context, tipe string) (float64, error)
}

type fgRollRepository struct {
	db *sql.DB
}

func NewFGRollRepository(db *sql.DB) FGRollRepository {
	return &fgRollRepository{db: db}
}

func (r *fgRollRepository) GetInventoryFGRoll(ctx context.Context, dariTanggal, sampaiTanggal time.Time) ([]model.InventoryFGRoll, error) {
	query := `EXEC dbo.P_InventoryFG_Roll @@DariTanggal = @p1, @@SampaiTanggal = @p2, @@Display = 'Web'`

	rows, err := r.db.QueryContext(ctx, query,
		sql.Named("p1", dariTanggal.Format("2006-01-02")),
		sql.Named("p2", sampaiTanggal.Format("2006-01-02")),
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []model.InventoryFGRoll
	for rows.Next() {
		var roll model.InventoryFGRoll
		err := rows.Scan(
			&roll.Tanggal, &roll.NoRoll, &roll.NoLHP, &roll.TglLHP, &roll.KodeKertas, &roll.Market,
			&roll.Jenis, &roll.Tipe, &roll.Kategori, &roll.PM, &roll.NamaProdukPPIC, &roll.Brightness,
			&roll.Grammature, &roll.Lebar, &roll.SatLebar, &roll.BeginStock, &roll.In_PRD, &roll.In_UDG,
			&roll.In_POT, &roll.In_RET, &roll.Out_SALE, &roll.Out_UDG, &roll.Out_POT, &roll.Out_BON,
			&roll.EndStock, &roll.BeginStockRp, &roll.In_PRDRp, &roll.In_UDGRp, &roll.In_POTRp,
			&roll.In_RETRp, &roll.Out_SALERp, &roll.Out_UDGRp, &roll.Out_POTRp, &roll.Out_BONRp,
			&roll.EndStockRp, &roll.LokasiRoll, &roll.DiaCore, &roll.SatDiaCore, &roll.KodeStock,
			&roll.KodeKhusus, &roll.KodeProblem, &roll.Problem, &roll.DetailProblem, &roll.Description,
			&roll.Disclaimer, &roll.Disposisi, &roll.Sheeter, &roll.UsiaStock, &roll.KategoriSale,
		)
		if err != nil {
			return nil, err
		}

		// Optimasi: abaikan baris yang sama sekali tidak ada stok maupun mutasi
		hasMovement := roll.In_PRD.Float64 != 0 || roll.In_UDG.Float64 != 0 || roll.In_POT.Float64 != 0 || roll.In_RET.Float64 != 0 ||
			roll.Out_SALE.Float64 != 0 || roll.Out_UDG.Float64 != 0 || roll.Out_POT.Float64 != 0 || roll.Out_BON.Float64 != 0
		hasStock := roll.BeginStock.Float64 != 0 || roll.EndStock.Float64 != 0 || roll.BeginStockRp.Float64 != 0 || roll.EndStockRp.Float64 != 0
		if !hasMovement && !hasStock {
			continue
		}

		results = append(results, roll)
	}

	return results, rows.Err()
}

// GetWarehouseCapacity mengambil kapasitas gudang dari tabel t_WRHCapacity berdasarkan Tipe
func (r *fgRollRepository) GetWarehouseCapacity(ctx context.Context, tipe string) (float64, error) {
	targetType := strings.TrimSpace(tipe)
	if targetType == "" {
		targetType = "FG Roll"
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
