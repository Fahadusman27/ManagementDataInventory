package repository

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"

	"backend/model"
)

type FGSheeterRepository interface {
	GetInventoryFGSheeter(ctx context.Context, dariTanggal, sampaiTanggal time.Time) ([]model.InventoryFGSheeter, error)
	GetWarehouseCapacity(ctx context.Context, tipe string) (float64, error)
}

type fgSheeterRepository struct {
	db *sql.DB
}

func NewFGSheeterRepository(db *sql.DB) FGSheeterRepository {
	return &fgSheeterRepository{db: db}
}

func (r *fgSheeterRepository) GetInventoryFGSheeter(ctx context.Context, dariTanggal, sampaiTanggal time.Time) ([]model.InventoryFGSheeter, error) {
	query := `EXEC dbo.P_InventoryFG_Sheeter @@DariTanggal = @p1, @@SampaiTanggal = @p2, @@Display = 'Web'`

	rows, err := r.db.QueryContext(ctx, query,
		sql.Named("p1", dariTanggal.Format("2006-01-02")),
		sql.Named("p2", sampaiTanggal.Format("2006-01-02")),
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	cols, err := rows.Columns()
	if err != nil {
		return nil, err
	}

	var results []model.InventoryFGSheeter
	for rows.Next() {
		var s model.InventoryFGSheeter
		scanDests := make([]interface{}, len(cols))
		for i, col := range cols {
			c := strings.ToLower(strings.TrimSpace(col))
			switch c {
			case "tanggal":
				scanDests[i] = &s.Tanggal
			case "kodekemas":
				scanDests[i] = &s.KodeKemas
			case "nolhp":
				scanDests[i] = &s.NoLHP
			case "tgllhp":
				scanDests[i] = &s.TglLHP
			case "kertasid":
				scanDests[i] = &s.KertasID
			case "kodekertas":
				scanDests[i] = &s.KodeKertas
			case "pm":
				scanDests[i] = &s.PM
			case "namaprodukppic":
				scanDests[i] = &s.NamaProdukPPIC
			case "market":
				scanDests[i] = &s.Market
			case "jenis":
				scanDests[i] = &s.Jenis
			case "tipe":
				scanDests[i] = &s.Tipe
			case "tipepacking":
				scanDests[i] = &s.TipePacking
			case "brightness":
				scanDests[i] = &s.Brightness
			case "grammature":
				scanDests[i] = &s.Grammature
			case "lebar":
				scanDests[i] = &s.Lebar
			case "satlebar":
				scanDests[i] = &s.SatLebar
			case "panjang":
				scanDests[i] = &s.Panjang
			case "satpanjang":
				scanDests[i] = &s.SatPanjang
			case "isiperpack":
				scanDests[i] = &s.IsiPerPack
			case "isiperbundlepallet":
				scanDests[i] = &s.IsiPerBundlePallet
			case "beginstock_pallet", "beginstockpallet":
				scanDests[i] = &s.BeginStock_Pallet
			case "beginstock_pack", "beginstockpack":
				scanDests[i] = &s.BeginStock_Pack
			case "beginstock_kg", "beginstockkg":
				scanDests[i] = &s.BeginStock_Kg
			case "beginstock_rp", "beginstockrp":
				scanDests[i] = &s.BeginStock_Rp
			case "inprd_pallet", "inprdpallet":
				scanDests[i] = &s.InPRD_Pallet
			case "inprd_pack", "inprdpack":
				scanDests[i] = &s.InPRD_Pack
			case "inprd_kg", "inprdkg":
				scanDests[i] = &s.InPRD_Kg
			case "inprd_rp", "inprdrp":
				scanDests[i] = &s.InPRD_Rp
			case "inret_pallet", "inretpallet":
				scanDests[i] = &s.InRET_Pallet
			case "inret_pack", "inretpack":
				scanDests[i] = &s.InRET_Pack
			case "inret_kg", "inretkg":
				scanDests[i] = &s.InRET_Kg
			case "inret_rp", "inretrp":
				scanDests[i] = &s.InRET_Rp
			case "inudg_pallet", "inudgpallet":
				scanDests[i] = &s.InUDG_Pallet
			case "inudg_pack", "inudgpack":
				scanDests[i] = &s.InUDG_Pack
			case "inudg_kg", "inudgkg":
				scanDests[i] = &s.InUDG_Kg
			case "inudg_rp", "inudgrp":
				scanDests[i] = &s.InUDG_Rp
			case "outsale_pallet", "outsalepallet":
				scanDests[i] = &s.OutSALE_Pallet
			case "outsale_pack", "outsalepack":
				scanDests[i] = &s.OutSALE_Pack
			case "outsale_kg", "outsalekg":
				scanDests[i] = &s.OutSALE_Kg
			case "outsale_rp", "outsalerp":
				scanDests[i] = &s.OutSALE_Rp
			case "outudg_pallet", "outudgpallet":
				scanDests[i] = &s.OutUDG_Pallet
			case "outudg_pack", "outudgpack":
				scanDests[i] = &s.OutUDG_Pack
			case "outudg_kg", "outudgkg":
				scanDests[i] = &s.OutUDG_Kg
			case "outudg_rp", "outudgrp":
				scanDests[i] = &s.OutUDG_Rp
			case "endstock_pallet", "endstockpallet":
				scanDests[i] = &s.EndStock_Pallet
			case "endstock_pack", "endstockpack":
				scanDests[i] = &s.EndStock_Pack
			case "endstock_kg", "endstockkg":
				scanDests[i] = &s.EndStock_Kg
			case "endstock_rp", "endstockrp":
				scanDests[i] = &s.EndStock_Rp
			case "usiastock":
				scanDests[i] = &s.UsiaStock
			case "kategorisale":
				scanDests[i] = &s.KategoriSale
			default:
				var discard interface{}
				scanDests[i] = &discard
			}
		}

		if err := rows.Scan(scanDests...); err != nil {
			return nil, err
		}
		results = append(results, s)
	}

	return results, rows.Err()
}

// GetWarehouseCapacity mengambil kapasitas gudang dari tabel t_WRHCapacity berdasarkan Tipe
func (r *fgSheeterRepository) GetWarehouseCapacity(ctx context.Context, tipe string) (float64, error) {
	targetType := strings.TrimSpace(tipe)
	if targetType == "" {
		targetType = "FG Sheeter"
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
