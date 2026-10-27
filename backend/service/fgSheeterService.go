package service

import (
	"context"
	"fmt"
	"sync"
	"time"

	"backend/model"
	"backend/pkg/cache"
	"backend/repository"
)

type FGSheeterService interface {
	GetFGSheeter(ctx context.Context, dariTanggal, sampaiTanggal time.Time, force bool) ([]model.InventoryFGSheeter, bool, error)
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
