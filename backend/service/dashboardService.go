package service

import (
	"context"
	"sync"
	"time"

	"backend/pkg/cache"
	"backend/pkg/logger"
)

type DashboardService interface {
	GetDefaultDateRange() (time.Time, time.Time)
	StartCacheWarmer(refreshInterval time.Duration)
}

type dashboardService struct {
	fgRollSvc    FGRollService
	fgSheeterSvc FGSheeterService
	stockSvc     StockService
	cache        *cache.MemoryCache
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
	logger.LogInfo("🔥 [Cache Warmer] Memulai pre-warming cache default (%s s/d %s)...",
		start.Format("2006-01-02"), end.Format("2006-01-02"))

	var wg sync.WaitGroup
	wg.Add(3)

	go func() {
		defer wg.Done()
		t0 := time.Now()
		_, _, err := s.fgRollSvc.GetFGRoll(context.Background(), start, end, true)
		if err != nil {
			logger.LogWarn("[Cache Warmer] Gagal pre-warm FG Roll: %v", err)
		} else {
			logger.LogInfo("[Cache Warmer] FG Roll siap di memori (%v)", time.Since(t0))
		}
	}()

	go func() {
		defer wg.Done()
		t0 := time.Now()
		_, _, err := s.fgSheeterSvc.GetFGSheeter(context.Background(), start, end, true)
		if err != nil {
			logger.LogWarn("[Cache Warmer] Gagal pre-warm FG Sheeter: %v", err)
		} else {
			logger.LogInfo("[Cache Warmer] FG Sheeter siap di memori (%v)", time.Since(t0))
		}
	}()

	go func() {
		defer wg.Done()
		t0 := time.Now()
		_, _, err := s.stockSvc.GetStockBarang(context.Background(), start, end, "B", true)
		if err != nil {
			logger.LogWarn("[Cache Warmer] Gagal pre-warm Stock Barang: %v", err)
		} else {
			logger.LogInfo("[Cache Warmer] Stock Barang siap di memori (%v)", time.Since(t0))
		}
	}()

	wg.Wait()
	logger.LogInfo("🚀 [Cache Warmer] Seluruh data default sudah siap di RAM!")
}
