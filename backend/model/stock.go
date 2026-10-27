package model

import (
	"database/sql"
)

// AllowedStockTypes mendefinisikan tipe inventaris yang diizinkan dan nama kategorinya
var AllowedStockTypes = map[string]string{
	"B": "Raw Material",
	"P": "Finishing Material",
	"A": "General Material",
	"R": "Fuel",
	"S": "Spareparts",
	"K": "Chemical",
}

// StockBarang mewakili 1 baris mutasi transaksi barang atau saldo akhir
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

// StockResult merepresentasikan hasil eksekusi P_StockBarang
type StockResult struct {
	Type              string                   `json:"type"`
	CategoryName      string                   `json:"categoryName"`
	StartDate         string                   `json:"startDate"`
	EndDate           string                   `json:"endDate"`
	Total             int                      `json:"total"`
	Columns           []string                 `json:"columns"`
	Data              []map[string]interface{} `json:"data"`
	OverOneYearAlerts []map[string]interface{} `json:"overOneYearAlerts,omitempty"`
}
