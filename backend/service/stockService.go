package service

import (
	"context"
	"fmt"
	"strings"
	"sync"
	"time"

	"backend/config"
	"backend/model"
	"backend/pkg/cache"
	"backend/repository"
)

type flightCall struct {
	wg  sync.WaitGroup
	val interface{}
	err error
}

type StockService interface {
	GetStockByType(ctx context.Context, tipe, startDate, endDate string, force bool) (*model.StockResult, bool, error)
	GetStockBarang(ctx context.Context, dariTanggal, sampaiTanggal time.Time, tipe string, force bool) ([]model.StockBarang, bool, error)
	GetWarehouseCapacity(ctx context.Context, tipe string) float64
	ClearCache()
}

type stockService struct {
	repo     repository.StockRepository
	cache    *cache.MemoryCache
	flightMu sync.Mutex
	inFlight map[string]*flightCall
}

func NewStockService(repo repository.StockRepository, c *cache.MemoryCache) StockService {
	return &stockService{
		repo:     repo,
		cache:    c,
		inFlight: make(map[string]*flightCall),
	}
}

func (s *stockService) GetStockByType(ctx context.Context, tipe, startDate, endDate string, force bool) (*model.StockResult, bool, error) {
	cacheKey := fmt.Sprintf("stock_sp:%s:%s:%s", tipe, startDate, endDate)

	if !force && s.cache != nil {
		if val, found := s.cache.Get(cacheKey); found {
			if res, ok := val.(*model.StockResult); ok {
				return res, true, nil
			}
		}
	}

	// SingleFlight Mutex
	s.flightMu.Lock()
	if call, ok := s.inFlight[cacheKey]; ok {
		s.flightMu.Unlock()
		call.wg.Wait()
		if call.err != nil {
			return nil, false, call.err
		}
		if res, ok := call.val.(*model.StockResult); ok {
			return res, true, nil
		}
	}

	flight := new(flightCall)
	flight.wg.Add(1)
	s.inFlight[cacheKey] = flight
	s.flightMu.Unlock()

	// Eksekusi query repository dengan timeout 180 detik
	execCtx, cancel := context.WithTimeout(context.Background(), 180*time.Second)
	defer cancel()

	config.LogInfo("📊 Mengambil data inventaris via Stored Procedure: Tipe=%s, Range=%s s/d %s", tipe, startDate, endDate)
	result, err := s.repo.GetStockByType(execCtx, tipe, startDate, endDate)

	flight.val = result
	flight.err = err

	if err == nil && s.cache != nil && result != nil {
		s.cache.Set(cacheKey, result, 30*time.Minute)
	}

	s.flightMu.Lock()
	delete(s.inFlight, cacheKey)
	s.flightMu.Unlock()

	flight.wg.Done()

	if err != nil {
		return nil, false, err
	}
	return result, false, nil
}

func (s *stockService) GetStockBarang(ctx context.Context, dariTanggal, sampaiTanggal time.Time, tipe string, force bool) ([]model.StockBarang, bool, error) {
	cacheKey := fmt.Sprintf("stock_barang:%s:%s:%s", dariTanggal.Format("2006-01-02"), sampaiTanggal.Format("2006-01-02"), tipe)

	if !force && s.cache != nil {
		if val, found := s.cache.Get(cacheKey); found {
			if data, ok := val.([]model.StockBarang); ok {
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
		if data, ok := c.val.([]model.StockBarang); ok {
			return data, true, nil
		}
	}

	c := new(flightCall)
	c.wg.Add(1)
	s.inFlight[cacheKey] = c
	s.flightMu.Unlock()

	execCtx, cancel := context.WithTimeout(context.Background(), 180*time.Second)
	defer cancel()

	data, err := s.repo.GetStockBarang(execCtx, dariTanggal, sampaiTanggal, tipe)
	c.val = data
	c.err = err

	if err == nil && s.cache != nil && len(data) > 0 {
		s.cache.Set(cacheKey, data, 45*time.Minute)
	}

	s.flightMu.Lock()
	delete(s.inFlight, cacheKey)
	s.flightMu.Unlock()

	c.wg.Done()

	if err != nil {
		return nil, false, err
	}
	return data, false, nil
}

func (s *stockService) ClearCache() {
	if s.cache != nil {
		s.cache.Clear()
	}
}

// GetWarehouseCapacity mengambil kapasitas gudang dari repository dengan in-memory cache dan fallback
func (s *stockService) GetWarehouseCapacity(ctx context.Context, tipe string) float64 {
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
		return 24500.0 // Default fallback kapasitas Raw Material (Tipe B)
	}

	if s.cache != nil {
		s.cache.Set(cacheKey, capVal, 10*time.Minute)
	}
	return capVal
}
