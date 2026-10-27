package service

import (
	"context"
	"fmt"
	"sort"
	"sync"
	"time"

	"backend/config"
	"backend/model"
	"backend/pkg/cache"
)

type DashboardService interface {
	GetDashboardSummary(ctx context.Context, start, end time.Time, force bool) (*model.DashboardSummaryData, bool, error)
	GetDefaultDateRange() (time.Time, time.Time)
	StartCacheWarmer(refreshInterval time.Duration)
}

type dashboardService struct {
	fgRollSvc    FGRollService
	fgSheeterSvc FGSheeterService
	stockSvc     StockService
	cache        *cache.MemoryCache
	flightMu     sync.Mutex
	inFlight     map[string]*flightCall
}

func NewDashboardService(
	fgRollSvc FGRollService,
	fgSheeterSvc FGSheeterService,
	stockSvc StockService,
	c *cache.MemoryCache,
) DashboardService {
	return &dashboardService{
		fgRollSvc:    fgRollSvc,
		fgSheeterSvc: fgSheeterSvc,
		stockSvc:     stockSvc,
		cache:        c,
		inFlight:     make(map[string]*flightCall),
	}
}

// GetDefaultDateRange menghitung rentang tanggal default:
// - Jika tanggal 1: tanggal 1 bulan sebelumnya s/d akhir bulan sebelumnya
// - Selain tanggal 1: tanggal 1 bulan berjalan s/d kemarin (atau hari ini jika H-1 < start)
func (s *dashboardService) GetDefaultDateRange() (time.Time, time.Time) {
	now := time.Now()
	var start, end time.Time
	if now.Day() == 1 {
		start = time.Date(now.Year(), now.Month()-1, 1, 0, 0, 0, 0, time.Local)
		end = time.Date(now.Year(), now.Month(), 0, 0, 0, 0, 0, time.Local)
	} else {
		start = time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.Local)
		end = now.AddDate(0, 0, -1)
		if end.Before(start) {
			end = now
		}
	}
	return start, end
}

func (s *dashboardService) GetDashboardSummary(ctx context.Context, start, end time.Time, force bool) (*model.DashboardSummaryData, bool, error) {
	cacheKey := fmt.Sprintf("dash_summary:%s:%s", start.Format("2006-01-02"), end.Format("2006-01-02"))

	if !force && s.cache != nil {
		if val, found := s.cache.Get(cacheKey); found {
			if data, ok := val.(*model.DashboardSummaryData); ok {
				return data, true, nil
			}
		}
	}

	s.flightMu.Lock()
	if c, ok := s.inFlight[cacheKey]; ok {
		s.flightMu.Unlock()
		c.wg.Wait()
		if c.err != nil {
			return nil, false, c.err
		}
		if data, ok := c.val.(*model.DashboardSummaryData); ok {
			return data, true, nil
		}
	}

	c := new(flightCall)
	c.wg.Add(1)
	s.inFlight[cacheKey] = c
	s.flightMu.Unlock()

	// Query paralel ke ketiga sumber data
	var (
		rolls    []model.InventoryFGRoll
		sheeters []model.InventoryFGSheeter
		rawMats  []model.StockBarang
		wg       sync.WaitGroup
		errRoll  error
		errSheet error
		errRaw   error
	)

	wg.Add(3)
	go func() {
		defer wg.Done()
		rolls, _, errRoll = s.fgRollSvc.GetFGRoll(ctx, start, end, force)
	}()
	go func() {
		defer wg.Done()
		sheeters, _, errSheet = s.fgSheeterSvc.GetFGSheeter(ctx, start, end, force)
	}()
	go func() {
		defer wg.Done()
		rawMats, _, errRaw = s.stockSvc.GetStockBarang(ctx, start, end, "B", force)
	}()
	wg.Wait()

	if errRoll != nil && errSheet != nil && errRaw != nil {
		c.err = fmt.Errorf("gagal memuat data ringkasan dashboard: %v", errRoll)
		s.flightMu.Lock()
		delete(s.inFlight, cacheKey)
		s.flightMu.Unlock()
		c.wg.Done()
		return nil, false, c.err
	}

	startDateStr := start.Format("2006-01-02")
	endDateStr := end.Format("2006-01-02")

	var stockRollKg, rollInKg, rollOutKg float64
	var stockSheeterKg, sheeterInKg, sheeterOutKg float64
	var stockRawMaterial float64
	var activities []model.DashboardActivity

	// Cari tanggal mutasi terbaru dalam data Roll
	var maxRollDate time.Time
	for _, r := range rolls {
		if !r.Tanggal.Valid {
			continue
		}
		tStr := r.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}
		if r.Tanggal.Time.After(maxRollDate) {
			maxRollDate = r.Tanggal.Time
		}
	}

	for _, r := range rolls {
		if !r.Tanggal.Valid {
			continue
		}
		tStr := r.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}

		if !maxRollDate.IsZero() && r.Tanggal.Time.Equal(maxRollDate) {
			stockRollKg += r.EndStock.Float64
		}

		inVal := r.In_PRD.Float64 + r.In_UDG.Float64 + r.In_POT.Float64 + r.In_RET.Float64
		outVal := r.Out_SALE.Float64 + r.Out_UDG.Float64 + r.Out_POT.Float64 + r.Out_BON.Float64
		rollInKg += inVal
		rollOutKg += outVal

		if inVal > 0 {
			activities = append(activities, model.DashboardActivity{
				Tanggal:  tStr,
				Kode:     r.NoRoll.String,
				Nama:     r.NamaProdukPPIC.String,
				Kategori: "Finished Goods Roll",
				Qty:      inVal,
				Satuan:   "Kg",
				Tipe:     "IN",
			})
		}
		if outVal > 0 {
			activities = append(activities, model.DashboardActivity{
				Tanggal:  tStr,
				Kode:     r.NoRoll.String,
				Nama:     r.NamaProdukPPIC.String,
				Kategori: "Finished Goods Roll",
				Qty:      outVal,
				Satuan:   "Kg",
				Tipe:     "OUT",
			})
		}
	}

	// Sheeter
	var maxSheeterDate time.Time
	for _, sh := range sheeters {
		if !sh.Tanggal.Valid {
			continue
		}
		tStr := sh.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}
		if sh.Tanggal.Time.After(maxSheeterDate) {
			maxSheeterDate = sh.Tanggal.Time
		}
	}

	for _, sh := range sheeters {
		if !sh.Tanggal.Valid {
			continue
		}
		tStr := sh.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}

		if !maxSheeterDate.IsZero() && sh.Tanggal.Time.Equal(maxSheeterDate) {
			stockSheeterKg += sh.EndStock_Kg.Float64
		}

		inKgVal := sh.InPRD_Kg.Float64 + sh.InRET_Kg.Float64 + sh.InUDG_Kg.Float64
		outKgVal := sh.OutSALE_Kg.Float64 + sh.OutUDG_Kg.Float64
		sheeterInKg += inKgVal
		sheeterOutKg += outKgVal

		if inKgVal > 0 {
			activities = append(activities, model.DashboardActivity{
				Tanggal:  tStr,
				Kode:     sh.KodeKemas.String,
				Nama:     sh.NamaProdukPPIC.String,
				Kategori: "Finished Goods Sheeter",
				Qty:      inKgVal,
				Satuan:   "Kg",
				Tipe:     "IN",
			})
		}
		if outKgVal > 0 {
			activities = append(activities, model.DashboardActivity{
				Tanggal:  tStr,
				Kode:     sh.KodeKemas.String,
				Nama:     sh.NamaProdukPPIC.String,
				Kategori: "Finished Goods Sheeter",
				Qty:      outKgVal,
				Satuan:   "Kg",
				Tipe:     "OUT",
			})
		}
	}

	// Raw Material (Tipe B)
	for _, rm := range rawMats {
		stockRawMaterial += rm.Unit.Float64
	}

	// Urutkan aktivitas transaksi terbaru ke terlama
	sort.Slice(activities, func(i, j int) bool {
		return activities[i].Tanggal > activities[j].Tanggal
	})
	if len(activities) > 10 {
		activities = activities[:10]
	}

	totalFgKg := stockRollKg + stockSheeterKg
	summary := &model.DashboardSummaryData{
		TotalFgKg:           totalFgKg,
		StockRollKg:         stockRollKg,
		StockSheeterKg:      stockSheeterKg,
		StockRawMaterial:    stockRawMaterial,
		TotalInKg:           rollInKg + sheeterInKg,
		TotalOutKg:          rollOutKg + sheeterOutKg,
		RollInKg:            rollInKg,
		RollOutKg:           rollOutKg,
		SheeterInKg:         sheeterInKg,
		SheeterOutKg:        sheeterOutKg,
		RollRowTotal:        len(rolls),
		SheeterRowTotal:     len(sheeters),
		RawMaterialRowTotal: len(rawMats),
		RecentActivities:    activities,
		GeneratedAt:         time.Now(),
	}

	c.val = summary
	c.err = nil

	if s.cache != nil {
		s.cache.Set(cacheKey, summary, 30*time.Minute)
	}

	s.flightMu.Lock()
	delete(s.inFlight, cacheKey)
	s.flightMu.Unlock()

	c.wg.Done()
	return summary, false, nil
}

func (s *dashboardService) StartCacheWarmer(refreshInterval time.Duration) {
	go func() {
		time.Sleep(2 * time.Second)
		s.warmDefaultCaches()

		ticker := time.NewTicker(refreshInterval)
		defer ticker.Stop()

		for range ticker.C {
			s.warmDefaultCaches()
		}
	}()
}

func (s *dashboardService) warmDefaultCaches() {
	start, end := s.GetDefaultDateRange()
	config.LogInfo("🔥 [Cache Warmer] Memulai pre-warming cache default (%s s/d %s)...",
		start.Format("2006-01-02"), end.Format("2006-01-02"))

	var wg sync.WaitGroup
	wg.Add(3)

	go func() {
		defer wg.Done()
		t0 := time.Now()
		_, _, err := s.fgRollSvc.GetFGRoll(context.Background(), start, end, true)
		if err != nil {
			config.LogWarn("[Cache Warmer] Gagal pre-warm FG Roll: %v", err)
		} else {
			config.LogInfo("[Cache Warmer] FG Roll siap di memori (%v)", time.Since(t0))
		}
	}()

	go func() {
		defer wg.Done()
		t0 := time.Now()
		_, _, err := s.fgSheeterSvc.GetFGSheeter(context.Background(), start, end, true)
		if err != nil {
			config.LogWarn("[Cache Warmer] Gagal pre-warm FG Sheeter: %v", err)
		} else {
			config.LogInfo("[Cache Warmer] FG Sheeter siap di memori (%v)", time.Since(t0))
		}
	}()

	go func() {
		defer wg.Done()
		t0 := time.Now()
		_, _, err := s.stockSvc.GetStockBarang(context.Background(), start, end, "B", true)
		if err != nil {
			config.LogWarn("[Cache Warmer] Gagal pre-warm Stock Barang: %v", err)
		} else {
			config.LogInfo("[Cache Warmer] Stock Barang siap di memori (%v)", time.Since(t0))
		}
	}()

	wg.Wait()
	config.LogInfo("🚀 [Cache Warmer] Seluruh data default sudah siap di RAM!")
}
