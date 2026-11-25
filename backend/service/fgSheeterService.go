package service

import (
	"context"
	"fmt"
	"strings"
	"sync"
	"time"

	"backend/model"
	"backend/pkg/cache"
	"backend/repository"
)

type FGSheeterService interface {
	GetFGSheeter(ctx context.Context, dariTanggal, sampaiTanggal time.Time, force bool) ([]model.InventoryFGSheeter, bool, error)
	BuildFGSheeterDashboard(ctx context.Context, start, end time.Time, force bool) (map[string]interface{}, bool, error)
	GetWarehouseCapacity(ctx context.Context, tipe string) float64
}

type fgSheeterService struct {
	repo     repository.FGSheeterRepository
	cache    *cache.MemoryCache
	flightMu sync.Mutex
	inFlight map[string]*flightCall
}

func NewFGSheeterService(repo repository.FGSheeterRepository, c *cache.MemoryCache) FGSheeterService {
	return &fgSheeterService{
		repo:     repo,
		cache:    c,
		inFlight: make(map[string]*flightCall),
	}
}

func (s *fgSheeterService) GetFGSheeter(ctx context.Context, dariTanggal, sampaiTanggal time.Time, force bool) ([]model.InventoryFGSheeter, bool, error) {
	key := fmt.Sprintf("fg_sheeter:%s:%s", dariTanggal.Format("2006-01-02"), sampaiTanggal.Format("2006-01-02"))

	if !force && s.cache != nil {
		if val, found := s.cache.Get(key); found {
			if data, ok := val.([]model.InventoryFGSheeter); ok {
				return data, true, nil
			}
		}
	}

	s.flightMu.Lock()
	if c, ok := s.inFlight[key]; ok {
		s.flightMu.Unlock()
		c.wg.Wait()
		if c.err != nil {
			return nil, false, c.err
		}
		if data, ok := c.val.([]model.InventoryFGSheeter); ok {
			return data, true, nil
		}
	}

	c := new(flightCall)
	c.wg.Add(1)
	s.inFlight[key] = c
	s.flightMu.Unlock()

	data, err := s.repo.GetInventoryFGSheeter(ctx, dariTanggal, sampaiTanggal)
	c.val = data
	c.err = err

	if err == nil && s.cache != nil && len(data) > 0 {
		s.cache.Set(key, data, 45*time.Minute)
	}

	s.flightMu.Lock()
	delete(s.inFlight, key)
	s.flightMu.Unlock()

	c.wg.Done()

	if err != nil {
		return nil, false, err
	}
	return data, false, nil
}

// GetWarehouseCapacity mengambil kapasitas gudang dari repository dengan in-memory cache dan fallback
func (s *fgSheeterService) GetWarehouseCapacity(ctx context.Context, tipe string) float64 {
	cacheKey := "wrh_capacity_" + strings.ToLower(strings.TrimSpace(tipe))
	if s.cache != nil {
		if val, ok := s.cache.Get(cacheKey); ok {
			if capVal, ok := val.(float64); ok && capVal > 0 {
				return capVal
			}
		}
	}

	capVal, err := s.repo.GetWarehouseCapacity(ctx, tipe)
	if err != nil || capVal <= 0 {
		return 5000.0
	}

	if s.cache != nil {
		s.cache.Set(cacheKey, capVal, 10*time.Minute)
	}
	return capVal
}

// BuildFGSheeterDashboard menghitung metrik akhir & utilisasi gudang FG Sheeter.
func (s *fgSheeterService) BuildFGSheeterDashboard(ctx context.Context, start, end time.Time, force bool) (map[string]interface{}, bool, error) {
	data, fromCache, err := s.GetFGSheeter(ctx, start, end, force)
	if err != nil {
		return nil, false, err
	}

	capTon := s.GetWarehouseCapacity(ctx, "FG Sheeter")
	if capTon <= 0 {
		capTon = 5000.0
	}

	endDateStr := end.Format("2006-01-02")
	hasEndDate := false
	for _, row := range data {
		if row.Tanggal.Valid && row.Tanggal.Time.Format("2006-01-02") == endDateStr {
			hasEndDate = true
			break
		}
	}

	targetDateStr := endDateStr
	if !hasEndDate && len(data) > 0 {
		latest := ""
		for _, row := range data {
			if row.Tanggal.Valid {
				if tStr := row.Tanggal.Time.Format("2006-01-02"); tStr > latest {
					latest = tStr
				}
			}
		}
		if latest != "" {
			targetDateStr = latest
		}
	}

	var endStockKg, endStockPallet, endStockPack, endStockRp float64
	for _, row := range data {
		if row.Tanggal.Valid && row.Tanggal.Time.Format("2006-01-02") == targetDateStr {
			endStockKg += row.EndStock_Kg.Float64
			endStockPallet += row.EndStock_Pallet.Float64
			endStockPack += row.EndStock_Pack.Float64
			endStockRp += row.EndStock_Rp.Float64
		}
	}

	totalEndTon := endStockKg / 1000.0
	totalEndRpJt := endStockRp / 1_000_000.0
	utilPct := 0.0
	if capTon > 0 {
		utilPct = (totalEndTon / capTon) * 100.0
	}

	return map[string]interface{}{
		"status":                  "success",
		"total":                   len(data),
		"startDate":               start.Format("2006-01-02"),
		"endDate":                 end.Format("2006-01-02"),
		"endStockKgAtEndDate":     endStockKg,
		"endStockPalletAtEndDate": endStockPallet,
		"endStockPackAtEndDate":   endStockPack,
		"warehouseUtil": map[string]interface{}{
			"tipe":             "FG Sheeter",
			"targetDate":       targetDateStr,
			"maxCapacityTon":   capTon,
			"totalEndStockTon": totalEndTon,
			"totalEndStockRp":  totalEndRpJt,
			"utilizationPct":   utilPct,
			"status":           classifyWarehouseStatus(utilPct),
		},
		"data": data,
	}, fromCache, nil
}
