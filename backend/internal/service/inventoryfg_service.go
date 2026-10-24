package service

import (
	"context"
	"database/sql"
	"time"

	"backend/internal/domain"
)

func GetInventoryFGRoll(db *sql.DB, dariTanggal, sampaiTanggal time.Time) ([]domain.InventoryFGRoll, error) {
	// Query EXEC ke SQL Server Stored Procedure
	query := `EXEC dbo.P_InventoryFG_Roll @p1, @p2`

	rows, err := db.QueryContext(context.Background(), query,
		dariTanggal.Format("2006-01-02"),
		sampaiTanggal.Format("2006-01-02"),
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []domain.InventoryFGRoll
	for rows.Next() {
		var r domain.InventoryFGRoll
		err := rows.Scan(
			&r.Tanggal, &r.NoRoll, &r.NoLHP, &r.TglLHP, &r.KodeKertas, &r.Market,
			&r.Jenis, &r.Tipe, &r.Kategori, &r.PM, &r.NamaProdukPPIC, &r.Brightness,
			&r.Grammature, &r.Lebar, &r.SatLebar, &r.BeginStock, &r.In_PRD, &r.In_UDG,
			&r.In_POT, &r.In_RET, &r.Out_SALE, &r.Out_UDG, &r.Out_POT, &r.Out_BON,
			&r.EndStock, &r.BeginStockRp, &r.In_PRDRp, &r.In_UDGRp, &r.In_POTRp,
			&r.In_RETRp, &r.Out_SALERp, &r.Out_UDGRp, &r.Out_POTRp, &r.Out_BONRp,
			&r.EndStockRp, &r.LokasiRoll, &r.DiaCore, &r.SatDiaCore, &r.KodeStock,
			&r.KodeKhusus, &r.KodeProblem, &r.Problem, &r.DetailProblem, &r.Description,
			&r.Disclaimer, &r.Disposisi, &r.Sheeter, &r.UsiaStock, &r.KategoriSale,
		)
		if err != nil {
			return nil, err
		}

		// Optimasi memori: abaikan baris yang 100% kosong (tidak ada stok awal/akhir, dan tidak ada mutasi masuk/keluar)
		hasMovement := r.In_PRD.Float64 != 0 || r.In_UDG.Float64 != 0 || r.In_POT.Float64 != 0 || r.In_RET.Float64 != 0 ||
			r.Out_SALE.Float64 != 0 || r.Out_UDG.Float64 != 0 || r.Out_POT.Float64 != 0 || r.Out_BON.Float64 != 0
		hasStock := r.BeginStock.Float64 != 0 || r.EndStock.Float64 != 0 || r.BeginStockRp.Float64 != 0 || r.EndStockRp.Float64 != 0
		if !hasMovement && !hasStock {
			continue
		}

		results = append(results, r)
	}
	return results, rows.Err()
}

func GetInventoryFGSheeter(db *sql.DB, dariTanggal, sampaiTanggal time.Time) ([]domain.InventoryFGSheeter, error) {
	// Query EXEC ke SQL Server Stored Procedure
	query := `EXEC dbo.P_InventoryFG_Sheeter @p1, @p2`

	rows, err := db.QueryContext(context.Background(), query,
		dariTanggal.Format("2006-01-02"),
		sampaiTanggal.Format("2006-01-02"),
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []domain.InventoryFGSheeter
	for rows.Next() {
		var s domain.InventoryFGSheeter
		err := rows.Scan(
			&s.Tanggal, &s.KodeKemas, &s.NoLHP, &s.TglLHP, &s.KertasID, &s.KodeKertas,
			&s.PM, &s.NamaProdukPPIC, &s.Market, &s.Jenis, &s.Tipe, &s.TipePacking,
			&s.Brightness, &s.Grammature, &s.Lebar, &s.SatLebar, &s.Panjang, &s.SatPanjang,
			&s.IsiPerPack, &s.IsiPerBundlePallet, &s.BeginStock_Pallet, &s.BeginStock_Pack,
			&s.BeginStock_Kg, &s.InPRD_Pallet, &s.InPRD_Pack, &s.InPRD_Kg, &s.InRET_Pallet,
			&s.InRET_Pack, &s.InRET_Kg, &s.InUDG_Pallet, &s.InUDG_Pack, &s.InUDG_Kg,
			&s.OutSALE_Pallet, &s.OutSALE_Pack, &s.OutSALE_Kg, &s.OutUDG_Pallet,
			&s.OutUDG_Pack, &s.OutUDG_Kg, &s.EndStock_Pallet, &s.EndStock_Pack,
			&s.EndStock_Kg, &s.UsiaStock, &s.KategoriSale,
		)
		if err != nil {
			return nil, err
		}
		results = append(results, s)
	}
	return results, rows.Err()
}