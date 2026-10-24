package domain

import "time"

type DashboardActivity struct {
	Tanggal  string  `json:"tanggal"`
	Kode     string  `json:"kode"`
	Nama     string  `json:"nama"`
	Kategori string  `json:"kategori"`
	Qty      float64 `json:"qty"`
	Satuan   string  `json:"satuan"`
	Tipe     string  `json:"tipe"`
}

type DashboardSummaryData struct {
	TotalFgKg          float64             `json:"totalFgKg"`
	StockRollKg        float64             `json:"stockRollKg"`
	StockSheeterKg     float64             `json:"stockSheeterKg"`
	StockRawMaterial   float64             `json:"stockRawMaterial"`
	TotalInKg          float64             `json:"totalInKg"`
	TotalOutKg         float64             `json:"totalOutKg"`
	RollInKg           float64             `json:"rollInKg"`
	RollOutKg          float64             `json:"rollOutKg"`
	SheeterInKg        float64             `json:"sheeterInKg"`
	SheeterOutKg       float64             `json:"sheeterOutKg"`
	RollRowTotal       int                 `json:"rollRowTotal"`
	SheeterRowTotal    int                 `json:"sheeterRowTotal"`
	RawMaterialRowTotal int                `json:"rawMaterialRowTotal"`
	RecentActivities   []DashboardActivity `json:"recentActivities"`
	GeneratedAt        time.Time           `json:"generatedAt"`
}
