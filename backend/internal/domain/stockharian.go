package domain

import (
	"database/sql"
)

// MutasiItem mewakili 1 baris transaksi (Masuk/Keluar) atau Saldo Awal
type StockBarang struct {
	Tanggal        sql.NullTime
	ItemID         sql.NullString
	Nama           sql.NullString
	Tipe           sql.NullString
	GroupPPIC      sql.NullString
	DeptID_SPPB    sql.NullString
	DeptID_SPI     sql.NullString
	Unit           sql.NullFloat64
	Rupiah         sql.NullFloat64
	UsiaStock      sql.NullString
	DeptPemakai    sql.NullString
	SubDeptPemakai sql.NullString
}
