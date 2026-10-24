package domain

import (
	. "database/sql"
)

type InventoryFGSheeter struct {
	Tanggal            NullTime
	KodeKemas          NullString
	NoLHP              NullString
	TglLHP             NullTime
	KertasID           NullString
	KodeKertas         NullString
	PM                 NullString
	NamaProdukPPIC     NullString
	Market             NullString
	Jenis              NullString
	Tipe               NullString
	TipePacking        NullString
	Brightness         NullFloat64
	Grammature         NullFloat64
	Lebar              NullFloat64
	SatLebar           NullString
	Panjang            NullFloat64
	SatPanjang         NullString
	IsiPerPack         NullFloat64
	IsiPerBundlePallet NullFloat64
	BeginStock_Pallet  NullFloat64
	BeginStock_Pack    NullFloat64
	BeginStock_Kg      NullFloat64
	InPRD_Pallet       NullFloat64
	InPRD_Pack         NullFloat64
	InPRD_Kg           NullFloat64
	InRET_Pallet       NullFloat64
	InRET_Pack         NullFloat64
	InRET_Kg           NullFloat64
	InUDG_Pallet       NullFloat64
	InUDG_Pack         NullFloat64
	InUDG_Kg           NullFloat64
	OutSALE_Pallet     NullFloat64
	OutSALE_Pack       NullFloat64
	OutSALE_Kg         NullFloat64
	OutUDG_Pallet      NullFloat64
	OutUDG_Pack        NullFloat64
	OutUDG_Kg          NullFloat64
	EndStock_Pallet    NullFloat64
	EndStock_Pack      NullFloat64
	EndStock_Kg        NullFloat64
	UsiaStock          NullString
	KategoriSale       NullString
}