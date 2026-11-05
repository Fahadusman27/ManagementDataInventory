package model

import (
	"database/sql"
	"encoding/json"
)

type InventoryFGSheeter struct {
	Tanggal            sql.NullTime
	KodeKemas          sql.NullString
	NoLHP              sql.NullString
	TglLHP             sql.NullTime
	KertasID           sql.NullString
	KodeKertas         sql.NullString
	PM                 sql.NullString
	NamaProdukPPIC     sql.NullString
	Market             sql.NullString
	Jenis              sql.NullString
	Tipe               sql.NullString
	TipePacking        sql.NullString
	Brightness         sql.NullFloat64
	Grammature         sql.NullFloat64
	Lebar              sql.NullFloat64
	SatLebar           sql.NullString
	Panjang            sql.NullFloat64
	SatPanjang         sql.NullString
	IsiPerPack         sql.NullFloat64
	IsiPerBundlePallet sql.NullFloat64
	BeginStock_Pallet  sql.NullFloat64
	BeginStock_Pack    sql.NullFloat64
	BeginStock_Kg      sql.NullFloat64
	InPRD_Pallet       sql.NullFloat64
	InPRD_Pack         sql.NullFloat64
	InPRD_Kg           sql.NullFloat64
	InRET_Pallet       sql.NullFloat64
	InRET_Pack         sql.NullFloat64
	InRET_Kg           sql.NullFloat64
	InUDG_Pallet       sql.NullFloat64
	InUDG_Pack         sql.NullFloat64
	InUDG_Kg           sql.NullFloat64
	OutSALE_Pallet     sql.NullFloat64
	OutSALE_Pack       sql.NullFloat64
	OutSALE_Kg         sql.NullFloat64
	OutUDG_Pallet      sql.NullFloat64
	OutUDG_Pack        sql.NullFloat64
	OutUDG_Kg          sql.NullFloat64
	EndStock_Pallet    sql.NullFloat64
	EndStock_Pack      sql.NullFloat64
	EndStock_Kg        sql.NullFloat64
	BeginStock_Rp      sql.NullFloat64
	InPRD_Rp           sql.NullFloat64
	InRET_Rp           sql.NullFloat64
	InUDG_Rp           sql.NullFloat64
	OutSALE_Rp         sql.NullFloat64
	OutUDG_Rp          sql.NullFloat64
	EndStock_Rp        sql.NullFloat64
	UsiaStock          sql.NullString
	KategoriSale       sql.NullString
}

// MarshalJSON menghasilkan JSON yang datar untuk FG Sheeter
func (s InventoryFGSheeter) MarshalJSON() ([]byte, error) {
	type Flat struct {
		Tanggal            *string  `json:"Tanggal,omitempty"`
		KodeKemas          *string  `json:"KodeKemas,omitempty"`
		NoLHP              *string  `json:"NoLHP,omitempty"`
		TglLHP             *string  `json:"TglLHP,omitempty"`
		KertasID           *string  `json:"KertasID,omitempty"`
		KodeKertas         *string  `json:"KodeKertas,omitempty"`
		PM                 *string  `json:"PM,omitempty"`
		NamaProdukPPIC     *string  `json:"NamaProdukPPIC,omitempty"`
		Market             *string  `json:"Market,omitempty"`
		Jenis              *string  `json:"Jenis,omitempty"`
		Tipe               *string  `json:"Tipe,omitempty"`
		TipePacking        *string  `json:"TipePacking,omitempty"`
		Brightness         *float64 `json:"Brightness,omitempty"`
		Grammature         *float64 `json:"Grammature,omitempty"`
		Lebar              *float64 `json:"Lebar,omitempty"`
		SatLebar           *string  `json:"SatLebar,omitempty"`
		Panjang            *float64 `json:"Panjang,omitempty"`
		SatPanjang         *string  `json:"SatPanjang,omitempty"`
		IsiPerPack         *float64 `json:"IsiPerPack,omitempty"`
		IsiPerBundlePallet *float64 `json:"IsiPerBundlePallet,omitempty"`
		BeginStock_Pallet  *float64 `json:"BeginStock_Pallet,omitempty"`
		BeginStock_Pack    *float64 `json:"BeginStock_Pack,omitempty"`
		BeginStock_Kg      *float64 `json:"BeginStock_Kg,omitempty"`
		InPRD_Pallet       *float64 `json:"InPRD_Pallet,omitempty"`
		InPRD_Pack         *float64 `json:"InPRD_Pack,omitempty"`
		InPRD_Kg           *float64 `json:"InPRD_Kg,omitempty"`
		InRET_Pallet       *float64 `json:"InRET_Pallet,omitempty"`
		InRET_Pack         *float64 `json:"InRET_Pack,omitempty"`
		InRET_Kg           *float64 `json:"InRET_Kg,omitempty"`
		InUDG_Pallet       *float64 `json:"InUDG_Pallet,omitempty"`
		InUDG_Pack         *float64 `json:"InUDG_Pack,omitempty"`
		InUDG_Kg           *float64 `json:"InUDG_Kg,omitempty"`
		OutSALE_Pallet     *float64 `json:"OutSALE_Pallet,omitempty"`
		OutSALE_Pack       *float64 `json:"OutSALE_Pack,omitempty"`
		OutSALE_Kg         *float64 `json:"OutSALE_Kg,omitempty"`
		OutUDG_Pallet      *float64 `json:"OutUDG_Pallet,omitempty"`
		OutUDG_Pack        *float64 `json:"OutUDG_Pack,omitempty"`
		OutUDG_Kg          *float64 `json:"OutUDG_Kg,omitempty"`
		EndStock_Pallet    *float64 `json:"EndStock_Pallet,omitempty"`
		EndStock_Pack      *float64 `json:"EndStock_Pack,omitempty"`
		EndStock_Kg        *float64 `json:"EndStock_Kg,omitempty"`
		BeginStock_Rp      *float64 `json:"BeginStock_Rp,omitempty"`
		InPRD_Rp           *float64 `json:"InPRD_Rp,omitempty"`
		InRET_Rp           *float64 `json:"InRET_Rp,omitempty"`
		InUDG_Rp           *float64 `json:"InUDG_Rp,omitempty"`
		OutSALE_Rp         *float64 `json:"OutSALE_Rp,omitempty"`
		OutUDG_Rp          *float64 `json:"OutUDG_Rp,omitempty"`
		EndStock_Rp        *float64 `json:"EndStock_Rp,omitempty"`
		UsiaStock          *string  `json:"UsiaStock,omitempty"`
		KategoriSale       *string  `json:"KategoriSale,omitempty"`
	}

	var f Flat
	if s.Tanggal.Valid {
		str := s.Tanggal.Time.Format("2006-01-02")
		f.Tanggal = &str
	}
	if s.KodeKemas.Valid && s.KodeKemas.String != "" {
		f.KodeKemas = &s.KodeKemas.String
	}
	if s.NoLHP.Valid && s.NoLHP.String != "" {
		f.NoLHP = &s.NoLHP.String
	}
	if s.TglLHP.Valid {
		str := s.TglLHP.Time.Format("2006-01-02")
		f.TglLHP = &str
	}
	if s.KertasID.Valid && s.KertasID.String != "" {
		f.KertasID = &s.KertasID.String
	}
	if s.KodeKertas.Valid && s.KodeKertas.String != "" {
		f.KodeKertas = &s.KodeKertas.String
	}
	if s.PM.Valid && s.PM.String != "" {
		f.PM = &s.PM.String
	}
	if s.NamaProdukPPIC.Valid && s.NamaProdukPPIC.String != "" {
		f.NamaProdukPPIC = &s.NamaProdukPPIC.String
	}
	if s.Market.Valid && s.Market.String != "" {
		f.Market = &s.Market.String
	}
	if s.Jenis.Valid && s.Jenis.String != "" {
		f.Jenis = &s.Jenis.String
	}
	if s.Tipe.Valid && s.Tipe.String != "" {
		f.Tipe = &s.Tipe.String
	}
	if s.TipePacking.Valid && s.TipePacking.String != "" {
		f.TipePacking = &s.TipePacking.String
	}
	if s.Brightness.Valid && s.Brightness.Float64 != 0 {
		f.Brightness = &s.Brightness.Float64
	}
	if s.Grammature.Valid && s.Grammature.Float64 != 0 {
		f.Grammature = &s.Grammature.Float64
	}
	if s.Lebar.Valid && s.Lebar.Float64 != 0 {
		f.Lebar = &s.Lebar.Float64
	}
	if s.SatLebar.Valid && s.SatLebar.String != "" {
		f.SatLebar = &s.SatLebar.String
	}
	if s.Panjang.Valid && s.Panjang.Float64 != 0 {
		f.Panjang = &s.Panjang.Float64
	}
	if s.SatPanjang.Valid && s.SatPanjang.String != "" {
		f.SatPanjang = &s.SatPanjang.String
	}
	if s.IsiPerPack.Valid && s.IsiPerPack.Float64 != 0 {
		f.IsiPerPack = &s.IsiPerPack.Float64
	}
	if s.IsiPerBundlePallet.Valid && s.IsiPerBundlePallet.Float64 != 0 {
		f.IsiPerBundlePallet = &s.IsiPerBundlePallet.Float64
	}
	if s.BeginStock_Pallet.Valid && s.BeginStock_Pallet.Float64 != 0 {
		f.BeginStock_Pallet = &s.BeginStock_Pallet.Float64
	}
	if s.BeginStock_Pack.Valid && s.BeginStock_Pack.Float64 != 0 {
		f.BeginStock_Pack = &s.BeginStock_Pack.Float64
	}
	if s.BeginStock_Kg.Valid && s.BeginStock_Kg.Float64 != 0 {
		f.BeginStock_Kg = &s.BeginStock_Kg.Float64
	}
	if s.InPRD_Pallet.Valid && s.InPRD_Pallet.Float64 != 0 {
		f.InPRD_Pallet = &s.InPRD_Pallet.Float64
	}
	if s.InPRD_Pack.Valid && s.InPRD_Pack.Float64 != 0 {
		f.InPRD_Pack = &s.InPRD_Pack.Float64
	}
	if s.InPRD_Kg.Valid && s.InPRD_Kg.Float64 != 0 {
		f.InPRD_Kg = &s.InPRD_Kg.Float64
	}
	if s.InRET_Pallet.Valid && s.InRET_Pallet.Float64 != 0 {
		f.InRET_Pallet = &s.InRET_Pallet.Float64
	}
	if s.InRET_Pack.Valid && s.InRET_Pack.Float64 != 0 {
		f.InRET_Pack = &s.InRET_Pack.Float64
	}
	if s.InRET_Kg.Valid && s.InRET_Kg.Float64 != 0 {
		f.InRET_Kg = &s.InRET_Kg.Float64
	}
	if s.InUDG_Pallet.Valid && s.InUDG_Pallet.Float64 != 0 {
		f.InUDG_Pallet = &s.InUDG_Pallet.Float64
	}
	if s.InUDG_Pack.Valid && s.InUDG_Pack.Float64 != 0 {
		f.InUDG_Pack = &s.InUDG_Pack.Float64
	}
	if s.InUDG_Kg.Valid && s.InUDG_Kg.Float64 != 0 {
		f.InUDG_Kg = &s.InUDG_Kg.Float64
	}
	if s.OutSALE_Pallet.Valid && s.OutSALE_Pallet.Float64 != 0 {
		f.OutSALE_Pallet = &s.OutSALE_Pallet.Float64
	}
	if s.OutSALE_Pack.Valid && s.OutSALE_Pack.Float64 != 0 {
		f.OutSALE_Pack = &s.OutSALE_Pack.Float64
	}
	if s.OutSALE_Kg.Valid && s.OutSALE_Kg.Float64 != 0 {
		f.OutSALE_Kg = &s.OutSALE_Kg.Float64
	}
	if s.OutUDG_Pallet.Valid && s.OutUDG_Pallet.Float64 != 0 {
		f.OutUDG_Pallet = &s.OutUDG_Pallet.Float64
	}
	if s.OutUDG_Pack.Valid && s.OutUDG_Pack.Float64 != 0 {
		f.OutUDG_Pack = &s.OutUDG_Pack.Float64
	}
	if s.OutUDG_Kg.Valid && s.OutUDG_Kg.Float64 != 0 {
		f.OutUDG_Kg = &s.OutUDG_Kg.Float64
	}
	if s.EndStock_Pallet.Valid && s.EndStock_Pallet.Float64 != 0 {
		f.EndStock_Pallet = &s.EndStock_Pallet.Float64
	}
	if s.EndStock_Pack.Valid && s.EndStock_Pack.Float64 != 0 {
		f.EndStock_Pack = &s.EndStock_Pack.Float64
	}
	if s.EndStock_Kg.Valid && s.EndStock_Kg.Float64 != 0 {
		f.EndStock_Kg = &s.EndStock_Kg.Float64
	}
	if s.BeginStock_Rp.Valid && s.BeginStock_Rp.Float64 != 0 {
		f.BeginStock_Rp = &s.BeginStock_Rp.Float64
	}
	if s.InPRD_Rp.Valid && s.InPRD_Rp.Float64 != 0 {
		f.InPRD_Rp = &s.InPRD_Rp.Float64
	}
	if s.InRET_Rp.Valid && s.InRET_Rp.Float64 != 0 {
		f.InRET_Rp = &s.InRET_Rp.Float64
	}
	if s.InUDG_Rp.Valid && s.InUDG_Rp.Float64 != 0 {
		f.InUDG_Rp = &s.InUDG_Rp.Float64
	}
	if s.OutSALE_Rp.Valid && s.OutSALE_Rp.Float64 != 0 {
		f.OutSALE_Rp = &s.OutSALE_Rp.Float64
	}
	if s.OutUDG_Rp.Valid && s.OutUDG_Rp.Float64 != 0 {
		f.OutUDG_Rp = &s.OutUDG_Rp.Float64
	}
	if s.EndStock_Rp.Valid && s.EndStock_Rp.Float64 != 0 {
		f.EndStock_Rp = &s.EndStock_Rp.Float64
	}
	if s.UsiaStock.Valid && s.UsiaStock.String != "" {
		f.UsiaStock = &s.UsiaStock.String
	}
	if s.KategoriSale.Valid && s.KategoriSale.String != "" {
		f.KategoriSale = &s.KategoriSale.String
	}

	return json.Marshal(f)
}
