package model

import (
	"database/sql"
	"encoding/json"
)

type InventoryFGRoll struct {
	Tanggal        sql.NullTime
	NoRoll         sql.NullString
	NoLHP          sql.NullString
	TglLHP         sql.NullTime
	KodeKertas     sql.NullString
	Market         sql.NullString
	Jenis          sql.NullString
	Tipe           sql.NullString
	Kategori       sql.NullString
	PM             sql.NullString
	NamaProdukPPIC sql.NullString
	Brightness     sql.NullFloat64
	Grammature     sql.NullFloat64
	Lebar          sql.NullFloat64
	SatLebar       sql.NullString
	BeginStock     sql.NullFloat64
	In_PRD         sql.NullFloat64
	In_UDG         sql.NullFloat64
	In_POT         sql.NullFloat64
	In_RET         sql.NullFloat64
	Out_SALE       sql.NullFloat64
	Out_UDG        sql.NullFloat64
	Out_POT        sql.NullFloat64
	Out_BON        sql.NullFloat64
	EndStock       sql.NullFloat64
	BeginStockRp   sql.NullFloat64
	In_PRDRp       sql.NullFloat64
	In_UDGRp       sql.NullFloat64
	In_POTRp       sql.NullFloat64
	In_RETRp       sql.NullFloat64
	Out_SALERp     sql.NullFloat64
	Out_UDGRp      sql.NullFloat64
	Out_POTRp      sql.NullFloat64
	Out_BONRp      sql.NullFloat64
	EndStockRp     sql.NullFloat64
	LokasiRoll     sql.NullString
	DiaCore        sql.NullFloat64
	SatDiaCore     sql.NullString
	KodeStock      sql.NullFloat64
	KodeKhusus     sql.NullString
	KodeProblem    sql.NullString
	Problem        sql.NullString
	DetailProblem  sql.NullString
	Description    sql.NullString
	Disclaimer     sql.NullString
	Disposisi      sql.NullString
	Sheeter        sql.NullInt64
	UsiaStock      sql.NullString
	KategoriSale   sql.NullString
}

// MarshalJSON menghasilkan JSON yang datar (flat primitives) dan hemat bandwidth.
// Ini mencegah memori browser melebihi batas 512MB V8 saat membaca puluhan ribu record.
func (r InventoryFGRoll) MarshalJSON() ([]byte, error) {
	type Flat struct {
		Tanggal        *string  `json:"Tanggal,omitempty"`
		NoRoll         *string  `json:"NoRoll,omitempty"`
		NoLHP          *string  `json:"NoLHP,omitempty"`
		TglLHP         *string  `json:"TglLHP,omitempty"`
		KodeKertas     *string  `json:"KodeKertas,omitempty"`
		Market         *string  `json:"Market,omitempty"`
		Jenis          *string  `json:"Jenis,omitempty"`
		Tipe           *string  `json:"Tipe,omitempty"`
		Kategori       *string  `json:"Kategori,omitempty"`
		PM             *string  `json:"PM,omitempty"`
		NamaProdukPPIC *string  `json:"NamaProdukPPIC,omitempty"`
		Brightness     *float64 `json:"Brightness,omitempty"`
		Grammature     *float64 `json:"Grammature,omitempty"`
		Lebar          *float64 `json:"Lebar,omitempty"`
		SatLebar       *string  `json:"SatLebar,omitempty"`
		BeginStock     *float64 `json:"BeginStock,omitempty"`
		In_PRD         *float64 `json:"In_PRD,omitempty"`
		In_UDG         *float64 `json:"In_UDG,omitempty"`
		In_POT         *float64 `json:"In_POT,omitempty"`
		In_RET         *float64 `json:"In_RET,omitempty"`
		Out_SALE       *float64 `json:"Out_SALE,omitempty"`
		Out_UDG        *float64 `json:"Out_UDG,omitempty"`
		Out_POT        *float64 `json:"Out_POT,omitempty"`
		Out_BON        *float64 `json:"Out_BON,omitempty"`
		EndStock       *float64 `json:"EndStock,omitempty"`
		BeginStockRp   *float64 `json:"BeginStockRp,omitempty"`
		In_PRDRp       *float64 `json:"In_PRDRp,omitempty"`
		In_UDGRp       *float64 `json:"In_UDGRp,omitempty"`
		In_POTRp       *float64 `json:"In_POTRp,omitempty"`
		In_RETRp       *float64 `json:"In_RETRp,omitempty"`
		Out_SALERp     *float64 `json:"Out_SALERp,omitempty"`
		Out_UDGRp      *float64 `json:"Out_UDGRp,omitempty"`
		Out_POTRp      *float64 `json:"Out_POTRp,omitempty"`
		Out_BONRp      *float64 `json:"Out_BONRp,omitempty"`
		EndStockRp     *float64 `json:"EndStockRp,omitempty"`
		LokasiRoll     *string  `json:"LokasiRoll,omitempty"`
		DiaCore        *float64 `json:"DiaCore,omitempty"`
		SatDiaCore     *string  `json:"SatDiaCore,omitempty"`
		KodeStock      *float64 `json:"KodeStock,omitempty"`
		KodeKhusus     *string  `json:"KodeKhusus,omitempty"`
		KodeProblem    *string  `json:"KodeProblem,omitempty"`
		Problem        *string  `json:"Problem,omitempty"`
		DetailProblem  *string  `json:"DetailProblem,omitempty"`
		Description    *string  `json:"Description,omitempty"`
		Disclaimer     *string  `json:"Disclaimer,omitempty"`
		Disposisi      *string  `json:"Disposisi,omitempty"`
		Sheeter        *int64   `json:"Sheeter,omitempty"`
		UsiaStock      *string  `json:"UsiaStock,omitempty"`
		KategoriSale   *string  `json:"KategoriSale,omitempty"`
	}

	var f Flat
	if r.Tanggal.Valid {
		s := r.Tanggal.Time.Format("2006-01-02")
		f.Tanggal = &s
	}
	if r.NoRoll.Valid && r.NoRoll.String != "" {
		f.NoRoll = &r.NoRoll.String
	}
	if r.NoLHP.Valid && r.NoLHP.String != "" {
		f.NoLHP = &r.NoLHP.String
	}
	if r.TglLHP.Valid {
		s := r.TglLHP.Time.Format("2006-01-02")
		f.TglLHP = &s
	}
	if r.KodeKertas.Valid && r.KodeKertas.String != "" {
		f.KodeKertas = &r.KodeKertas.String
	}
	if r.Market.Valid && r.Market.String != "" {
		f.Market = &r.Market.String
	}
	if r.Jenis.Valid && r.Jenis.String != "" {
		f.Jenis = &r.Jenis.String
	}
	if r.Tipe.Valid && r.Tipe.String != "" {
		f.Tipe = &r.Tipe.String
	}
	if r.Kategori.Valid && r.Kategori.String != "" {
		f.Kategori = &r.Kategori.String
	}
	if r.PM.Valid && r.PM.String != "" {
		f.PM = &r.PM.String
	}
	if r.NamaProdukPPIC.Valid && r.NamaProdukPPIC.String != "" {
		f.NamaProdukPPIC = &r.NamaProdukPPIC.String
	}
	if r.Brightness.Valid && r.Brightness.Float64 != 0 {
		f.Brightness = &r.Brightness.Float64
	}
	if r.Grammature.Valid && r.Grammature.Float64 != 0 {
		f.Grammature = &r.Grammature.Float64
	}
	if r.Lebar.Valid && r.Lebar.Float64 != 0 {
		f.Lebar = &r.Lebar.Float64
	}
	if r.SatLebar.Valid && r.SatLebar.String != "" {
		f.SatLebar = &r.SatLebar.String
	}
	if r.BeginStock.Valid && r.BeginStock.Float64 != 0 {
		f.BeginStock = &r.BeginStock.Float64
	}
	if r.In_PRD.Valid && r.In_PRD.Float64 != 0 {
		f.In_PRD = &r.In_PRD.Float64
	}
	if r.In_UDG.Valid && r.In_UDG.Float64 != 0 {
		f.In_UDG = &r.In_UDG.Float64
	}
	if r.In_POT.Valid && r.In_POT.Float64 != 0 {
		f.In_POT = &r.In_POT.Float64
	}
	if r.In_RET.Valid && r.In_RET.Float64 != 0 {
		f.In_RET = &r.In_RET.Float64
	}
	if r.Out_SALE.Valid && r.Out_SALE.Float64 != 0 {
		f.Out_SALE = &r.Out_SALE.Float64
	}
	if r.Out_UDG.Valid && r.Out_UDG.Float64 != 0 {
		f.Out_UDG = &r.Out_UDG.Float64
	}
	if r.Out_POT.Valid && r.Out_POT.Float64 != 0 {
		f.Out_POT = &r.Out_POT.Float64
	}
	if r.Out_BON.Valid && r.Out_BON.Float64 != 0 {
		f.Out_BON = &r.Out_BON.Float64
	}
	if r.EndStock.Valid && r.EndStock.Float64 != 0 {
		f.EndStock = &r.EndStock.Float64
	}
	if r.BeginStockRp.Valid && r.BeginStockRp.Float64 != 0 {
		f.BeginStockRp = &r.BeginStockRp.Float64
	}
	if r.In_PRDRp.Valid && r.In_PRDRp.Float64 != 0 {
		f.In_PRDRp = &r.In_PRDRp.Float64
	}
	if r.In_UDGRp.Valid && r.In_UDGRp.Float64 != 0 {
		f.In_UDGRp = &r.In_UDGRp.Float64
	}
	if r.In_POTRp.Valid && r.In_POTRp.Float64 != 0 {
		f.In_POTRp = &r.In_POTRp.Float64
	}
	if r.In_RETRp.Valid && r.In_RETRp.Float64 != 0 {
		f.In_RETRp = &r.In_RETRp.Float64
	}
	if r.Out_SALERp.Valid && r.Out_SALERp.Float64 != 0 {
		f.Out_SALERp = &r.Out_SALERp.Float64
	}
	if r.Out_UDGRp.Valid && r.Out_UDGRp.Float64 != 0 {
		f.Out_UDGRp = &r.Out_UDGRp.Float64
	}
	if r.Out_POTRp.Valid && r.Out_POTRp.Float64 != 0 {
		f.Out_POTRp = &r.Out_POTRp.Float64
	}
	if r.Out_BONRp.Valid && r.Out_BONRp.Float64 != 0 {
		f.Out_BONRp = &r.Out_BONRp.Float64
	}
	if r.EndStockRp.Valid && r.EndStockRp.Float64 != 0 {
		f.EndStockRp = &r.EndStockRp.Float64
	}
	if r.LokasiRoll.Valid && r.LokasiRoll.String != "" {
		f.LokasiRoll = &r.LokasiRoll.String
	}
	if r.DiaCore.Valid && r.DiaCore.Float64 != 0 {
		f.DiaCore = &r.DiaCore.Float64
	}
	if r.SatDiaCore.Valid && r.SatDiaCore.String != "" {
		f.SatDiaCore = &r.SatDiaCore.String
	}
	if r.KodeStock.Valid && r.KodeStock.Float64 != 0 {
		f.KodeStock = &r.KodeStock.Float64
	}
	if r.KodeKhusus.Valid && r.KodeKhusus.String != "" {
		f.KodeKhusus = &r.KodeKhusus.String
	}
	if r.KodeProblem.Valid && r.KodeProblem.String != "" {
		f.KodeProblem = &r.KodeProblem.String
	}
	if r.Problem.Valid && r.Problem.String != "" {
		f.Problem = &r.Problem.String
	}
	if r.DetailProblem.Valid && r.DetailProblem.String != "" {
		f.DetailProblem = &r.DetailProblem.String
	}
	if r.Description.Valid && r.Description.String != "" {
		f.Description = &r.Description.String
	}
	if r.Disclaimer.Valid && r.Disclaimer.String != "" {
		f.Disclaimer = &r.Disclaimer.String
	}
	if r.Disposisi.Valid && r.Disposisi.String != "" {
		f.Disposisi = &r.Disposisi.String
	}
	if r.Sheeter.Valid && r.Sheeter.Int64 != 0 {
		f.Sheeter = &r.Sheeter.Int64
	}
	if r.UsiaStock.Valid && r.UsiaStock.String != "" {
		f.UsiaStock = &r.UsiaStock.String
	}
	if r.KategoriSale.Valid && r.KategoriSale.String != "" {
		f.KategoriSale = &r.KategoriSale.String
	}

	return json.Marshal(f)
}
