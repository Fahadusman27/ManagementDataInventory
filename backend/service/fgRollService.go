package service

import (
	"context"
	"fmt"
	"sort"
	"strings"
	"sync"
	"time"

	"backend/model"
	"backend/pkg/cache"
	"backend/repository"
)

type FGRollService interface {
	GetFGRoll(ctx context.Context, dariTanggal, sampaiTanggal time.Time, force bool) ([]model.InventoryFGRoll, bool, error)
	FilterFGRoll(data []model.InventoryFGRoll, produkFilter, pmFilter, grammatureFilter []string) []model.InventoryFGRoll
	BuildFGRollDashboard(ctx context.Context, data []model.InventoryFGRoll, start, end time.Time) map[string]interface{}
	GetFGRollSummary(data []model.InventoryFGRoll, start, end time.Time) map[string]interface{}
	GetFGRollCharts(data []model.InventoryFGRoll, start, end time.Time) map[string]interface{}
	GetFGRollTable(data []model.InventoryFGRoll, start, end time.Time, search, sortBy, sortDir string, pageNum, limitNum int) map[string]interface{}
	GetWarehouseCapacity(ctx context.Context, tipe string) float64
}

type fgRollService struct {
	repo     repository.FGRollRepository
	cache    *cache.MemoryCache
	flightMu sync.Mutex
	inFlight map[string]*flightCall
}

func NewFGRollService(repo repository.FGRollRepository, c *cache.MemoryCache) FGRollService {
	return &fgRollService{
		repo:     repo,
		cache:    c,
		inFlight: make(map[string]*flightCall),
	}
}

func (s *fgRollService) GetFGRoll(ctx context.Context, dariTanggal, sampaiTanggal time.Time, force bool) ([]model.InventoryFGRoll, bool, error) {
	key := fmt.Sprintf("fg_roll:%s:%s", dariTanggal.Format("2006-01-02"), sampaiTanggal.Format("2006-01-02"))

	if !force && s.cache != nil {
		if val, found := s.cache.Get(key); found {
			if data, ok := val.([]model.InventoryFGRoll); ok {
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
		if data, ok := c.val.([]model.InventoryFGRoll); ok {
			return data, true, nil
		}
	}

	c := new(flightCall)
	c.wg.Add(1)
	s.inFlight[key] = c
	s.flightMu.Unlock()

	data, err := s.repo.GetInventoryFGRoll(ctx, dariTanggal, sampaiTanggal)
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

func (s *fgRollService) FilterFGRoll(data []model.InventoryFGRoll, produkFilter, pmFilter, grammatureFilter []string) []model.InventoryFGRoll {
	if len(produkFilter) == 0 && len(pmFilter) == 0 && len(grammatureFilter) == 0 {
		return data
	}

	produkSet := make(map[string]bool, len(produkFilter))
	for _, v := range produkFilter {
		produkSet[v] = true
	}
	pmSet := make(map[string]bool, len(pmFilter))
	for _, v := range pmFilter {
		pmSet[v] = true
	}

	var filtered []model.InventoryFGRoll
	for _, row := range data {
		if len(produkSet) > 0 && !produkSet[row.NamaProdukPPIC.String] {
			continue
		}
		if len(pmSet) > 0 && !pmSet[row.PM.String] {
			continue
		}
		if len(grammatureFilter) > 0 {
			matched := false
			gramStr := fmt.Sprintf("%.0f", row.Grammature.Float64)
			for _, gf := range grammatureFilter {
				if gf == gramStr {
					matched = true
					break
				}
			}
			if !matched {
				continue
			}
		}
		filtered = append(filtered, row)
	}

	return filtered
}

func (s *fgRollService) GetFGRollSummary(data []model.InventoryFGRoll, start, end time.Time) map[string]interface{} {
	startStr := start.Format("2006-01-02")
	endStr := end.Format("2006-01-02")

	var beginKg, beginRp, endKg, endRp float64
	var inKg, inRp, outKg, outRp float64
	beginRollSet := make(map[string]bool)
	endRollSet := make(map[string]bool)
	inRollSet := make(map[string]bool)
	outRollSet := make(map[string]bool)
	agedRollSet := make(map[string]bool)
	var agedKg, agedRp float64

	var minDate, maxDate time.Time
	for _, row := range data {
		if !row.Tanggal.Valid {
			continue
		}
		tStr := row.Tanggal.Time.Format("2006-01-02")
		if tStr < startStr || tStr > endStr {
			continue
		}
		if minDate.IsZero() || row.Tanggal.Time.Before(minDate) {
			minDate = row.Tanggal.Time
		}
		if maxDate.IsZero() || row.Tanggal.Time.After(maxDate) {
			maxDate = row.Tanggal.Time
		}
	}

	for _, row := range data {
		if !row.Tanggal.Valid {
			continue
		}
		tStr := row.Tanggal.Time.Format("2006-01-02")
		if tStr < startStr || tStr > endStr {
			continue
		}
		noRoll := row.NoRoll.String

		if !minDate.IsZero() && row.Tanggal.Time.Equal(minDate) {
			beginKg += row.BeginStock.Float64
			beginRp += row.BeginStockRp.Float64
			if noRoll != "" {
				beginRollSet[noRoll] = true
			}
		}

		if !maxDate.IsZero() && row.Tanggal.Time.Equal(maxDate) {
			endKg += row.EndStock.Float64
			endRp += row.EndStockRp.Float64
			if noRoll != "" {
				endRollSet[noRoll] = true
			}
		}

		totalIn := row.In_PRD.Float64 + row.In_UDG.Float64 + row.In_POT.Float64 + row.In_RET.Float64
		totalInRp := row.In_PRDRp.Float64 + row.In_UDGRp.Float64 + row.In_POTRp.Float64 + row.In_RETRp.Float64
		if totalIn > 0 || totalInRp > 0 {
			inKg += totalIn
			inRp += totalInRp
			if noRoll != "" {
				inRollSet[noRoll] = true
			}
		}

		totalOut := row.Out_SALE.Float64 + row.Out_UDG.Float64 + row.Out_POT.Float64 + row.Out_BON.Float64
		totalOutRp := row.Out_SALERp.Float64 + row.Out_UDGRp.Float64 + row.Out_POTRp.Float64 + row.Out_BONRp.Float64
		if totalOut > 0 || totalOutRp > 0 {
			outKg += totalOut
			outRp += totalOutRp
			if noRoll != "" {
				outRollSet[noRoll] = true
			}
		}

		if row.UsiaStock.String == "> 1 Tahun" || row.UsiaStock.String == "> 6 Bulan" {
			agedKg += row.EndStock.Float64
			agedRp += row.EndStockRp.Float64
			if noRoll != "" {
				agedRollSet[noRoll] = true
			}
		}
	}

	return map[string]interface{}{
		"begin_stock": map[string]interface{}{
			"rolls": len(beginRollSet),
			"kg":    beginKg,
			"rp":    beginRp,
		},
		"end_stock": map[string]interface{}{
			"rolls": len(endRollSet),
			"kg":    endKg,
			"rp":    endRp,
		},
		"total_in": map[string]interface{}{
			"rolls": len(inRollSet),
			"kg":    inKg,
			"rp":    inRp,
		},
		"total_out": map[string]interface{}{
			"rolls": len(outRollSet),
			"kg":    outKg,
			"rp":    outRp,
		},
		"aged_stock": map[string]interface{}{
			"rolls": len(agedRollSet),
			"kg":    agedKg,
			"rp":    agedRp,
		},
		"date_range": map[string]string{
			"start": startStr,
			"end":   endStr,
		},
	}
}

func (s *fgRollService) GetFGRollCharts(data []model.InventoryFGRoll, start, end time.Time) map[string]interface{} {
	startStr := start.Format("2006-01-02")
	endStr := end.Format("2006-01-02")

	type DailyEntry struct {
		Date        string  `json:"date"`
		EndQtyKg    float64 `json:"end_qty_kg"`
		ChangeQtyKg float64 `json:"change_qty_kg"`
	}
	dailyMap := map[string]float64{}
	for _, row := range data {
		if !row.Tanggal.Valid {
			continue
		}
		tStr := row.Tanggal.Time.Format("2006-01-02")
		if tStr < startStr || tStr > endStr {
			continue
		}
		dailyMap[tStr] += row.EndStock.Float64
	}

	dates := make([]string, 0, len(dailyMap))
	for d := range dailyMap {
		dates = append(dates, d)
	}
	sort.Strings(dates)

	dailyTrend := make([]DailyEntry, 0, len(dates))
	var prevEnd float64
	for _, d := range dates {
		cur := dailyMap[d]
		dailyTrend = append(dailyTrend, DailyEntry{
			Date:        d,
			EndQtyKg:    cur,
			ChangeQtyKg: cur - prevEnd,
		})
		prevEnd = cur
	}

	return map[string]interface{}{
		"daily_trend": dailyTrend,
		"date_range": map[string]string{
			"start": startStr,
			"end":   endStr,
		},
	}
}

func (s *fgRollService) GetFGRollTable(data []model.InventoryFGRoll, start, end time.Time, search, sortBy, sortDir string, pageNum, limitNum int) map[string]interface{} {
	startStr := start.Format("2006-01-02")
	endStr := end.Format("2006-01-02")

	var rows []model.InventoryFGRoll
	for _, row := range data {
		if !row.Tanggal.Valid {
			continue
		}
		tStr := row.Tanggal.Time.Format("2006-01-02")
		if tStr < startStr || tStr > endStr {
			continue
		}

		if search != "" {
			match := strings.Contains(strings.ToLower(row.NoRoll.String), search) ||
				strings.Contains(strings.ToLower(row.NamaProdukPPIC.String), search) ||
				strings.Contains(strings.ToLower(row.KodeKertas.String), search)
			if !match {
				continue
			}
		}
		rows = append(rows, row)
	}

	total := len(rows)
	startIdx := (pageNum - 1) * limitNum
	endIdx := startIdx + limitNum

	if startIdx > total {
		startIdx = total
	}
	if endIdx > total {
		endIdx = total
	}

	paged := rows[startIdx:endIdx]

	return map[string]interface{}{
		"data":  paged,
		"total": total,
		"page":  pageNum,
		"limit": limitNum,
	}
}

// GetWarehouseCapacity mengambil kapasitas gudang dari repository dengan in-memory cache dan fallback
func (s *fgRollService) GetWarehouseCapacity(ctx context.Context, tipe string) float64 {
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

// BuildFGRollDashboard menghitung utilisasi gudang dan menyusun payload dashboard FG Roll.
func (s *fgRollService) BuildFGRollDashboard(ctx context.Context, data []model.InventoryFGRoll, start, end time.Time) map[string]interface{} {
	capTon := s.GetWarehouseCapacity(ctx, "FG Roll")
	if capTon <= 0 {
		capTon = 5000.0
	}
	const fgRollCapacityRpJt = 25000.0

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

	var totalEndKg, totalEndRp float64
	for _, row := range data {
		if row.Tanggal.Valid && row.Tanggal.Time.Format("2006-01-02") == targetDateStr {
			totalEndKg += row.EndStock.Float64
			totalEndRp += row.EndStockRp.Float64
		}
	}
	totalEndTon := totalEndKg / 1000.0
	totalEndRpJt := totalEndRp / 1_000_000.0
	utilPct := 0.0
	if capTon > 0 {
		utilPct = (totalEndTon / capTon) * 100.0
	}

	return map[string]interface{}{
		"status":    "success",
		"total":     len(data),
		"startDate": start.Format("2006-01-02"),
		"endDate":   end.Format("2006-01-02"),
		"warehouseUtil": map[string]interface{}{
			"tipe":             "FG Roll",
			"targetDate":       targetDateStr,
			"maxCapacityTon":   capTon,
			"maxCapacityRpJt":  fgRollCapacityRpJt,
			"totalEndStockTon": totalEndTon,
			"totalEndStockRp":  totalEndRpJt,
			"utilizationPct":   utilPct,
			"status":           classifyWarehouseStatus(utilPct),
		},
		"data": data,
	}
}
