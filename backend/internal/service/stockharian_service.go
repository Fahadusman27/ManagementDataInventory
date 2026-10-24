package service

import (
	"context"
	"database/sql"
	"fmt"
	"strconv"
	"time"

	"backend/internal/domain"
)

func toFloat(val interface{}) float64 {
	if val == nil {
		return 0
	}
	switch v := val.(type) {
	case float64:
		return v
	case float32:
		return float64(v)
	case int:
		return float64(v)
	case int64:
		return float64(v)
	case []byte:
		f, _ := strconv.ParseFloat(string(v), 64)
		return f
	case string:
		f, _ := strconv.ParseFloat(v, 64)
		return f
	default:
		f, _ := strconv.ParseFloat(fmt.Sprint(v), 64)
		return f
	}
}

func toStr(val interface{}) string {
	if val == nil {
		return ""
	}
	switch v := val.(type) {
	case []byte:
		return string(v)
	default:
		return fmt.Sprint(v)
	}
}

// GetStockBarang mengambil data stok barang menggunakan GetStockByType dengan @@Display = 'Web' dan mutex pengaman ##Item
func GetStockBarang(db *sql.DB, dariTanggal, sampaiTanggal time.Time, tipe string) ([]domain.StockBarang, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 180*time.Second)
	defer cancel()

	res, err := GetStockByType(ctx, db, tipe, dariTanggal.Format("2006-01-02"), sampaiTanggal.Format("2006-01-02"))
	if err != nil {
		return nil, err
	}

	var results []domain.StockBarang
	for _, row := range res.Data {
		var s domain.StockBarang

		// ItemID
		if v, ok := row["ItemID"]; ok && v != nil {
			s.ItemID = sql.NullString{String: toStr(v), Valid: true}
		} else if v, ok := row["KdBrg"]; ok && v != nil {
			s.ItemID = sql.NullString{String: toStr(v), Valid: true}
		}

		// Nama
		if v, ok := row["Nama"]; ok && v != nil {
			s.Nama = sql.NullString{String: toStr(v), Valid: true}
		} else if v, ok := row["NmBrg"]; ok && v != nil {
			s.Nama = sql.NullString{String: toStr(v), Valid: true}
		}

		// Tipe
		if v, ok := row["Tipe"]; ok && v != nil {
			s.Tipe = sql.NullString{String: toStr(v), Valid: true}
		}

		// GroupPPIC
		if v, ok := row["GroupPPIC"]; ok && v != nil {
			s.GroupPPIC = sql.NullString{String: toStr(v), Valid: true}
		}

		// DeptID_SPPB
		if v, ok := row["DeptID_SPPB"]; ok && v != nil {
			s.DeptID_SPPB = sql.NullString{String: toStr(v), Valid: true}
		}

		// DeptID_SPI
		if v, ok := row["DeptID_SPI"]; ok && v != nil {
			s.DeptID_SPI = sql.NullString{String: toStr(v), Valid: true}
		}

		// Unit
		if v, ok := row["Unit"]; ok && v != nil {
			s.Unit = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		} else if v, ok := row["AkhirUnit"]; ok && v != nil {
			s.Unit = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		} else if v, ok := row["SaldoAkhir"]; ok && v != nil {
			s.Unit = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		}

		// Rupiah
		if v, ok := row["Rupiah"]; ok && v != nil {
			s.Rupiah = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		} else if v, ok := row["AkhirRupiah"]; ok && v != nil {
			s.Rupiah = sql.NullFloat64{Float64: toFloat(v), Valid: true}
		}

		// UsiaStock
		if v, ok := row["UsiaStock"]; ok && v != nil {
			s.UsiaStock = sql.NullString{String: toStr(v), Valid: true}
		} else if v, ok := row["Aging"]; ok && v != nil {
			s.UsiaStock = sql.NullString{String: toStr(v), Valid: true}
		}

		// DeptPemakai & SubDeptPemakai
		if v, ok := row["DeptPemakai"]; ok && v != nil {
			s.DeptPemakai = sql.NullString{String: toStr(v), Valid: true}
		}
		if v, ok := row["SubDeptPemakai"]; ok && v != nil {
			s.SubDeptPemakai = sql.NullString{String: toStr(v), Valid: true}
		}

		// Tanggal
		if v, ok := row["Tanggal"]; ok && v != nil {
			if t, ok := v.(time.Time); ok {
				s.Tanggal = sql.NullTime{Time: t, Valid: true}
			} else if t, err := time.Parse("2006-01-02", toStr(v)); err == nil {
				s.Tanggal = sql.NullTime{Time: t, Valid: true}
			}
		}
		if !s.Tanggal.Valid {
			s.Tanggal = sql.NullTime{Time: sampaiTanggal, Valid: true}
		}

		results = append(results, s)
	}

	return results, nil
}