package repository

import (
	"context"
	"database/sql"
	"time"

	"backend/model"
)

type FGSheeterRepository interface {
	GetInventoryFGSheeter(ctx context.Context, dariTanggal, sampaiTanggal time.Time) ([]model.InventoryFGSheeter, error)
}

type fgSheeterRepository struct {
	db *sql.DB
}

func NewFGSheeterRepository(db *sql.DB) FGSheeterRepository {
	return &fgSheeterRepository{db: db}
}

func (r *fgSheeterRepository) GetInventoryFGSheeter(ctx context.Context, dariTanggal, sampaiTanggal time.Time) ([]model.InventoryFGSheeter, error) {
	query := `EXEC dbo.P_InventoryFG_Sheeter @p1, @p2`

	rows, err := r.db.QueryContext(ctx, query,
		dariTanggal.Format("2006-01-02"),
		sampaiTanggal.Format("2006-01-02"),
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []model.InventoryFGSheeter
	for rows.Next() {
		var s model.InventoryFGSheeter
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
