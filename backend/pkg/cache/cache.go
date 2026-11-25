package cache

import (
	"sync"
	"time"
)

type item struct {
	value      interface{}
	expiration int64
}

// MemoryCache adalah in-memory thread-safe key-value cache dengan TTL & batas kapasitas
type MemoryCache struct {
	mu       sync.RWMutex
	items    map[string]item
	maxItems int
}

// NewMemoryCache membuat instance baru dengan background cleanup routine dan batas kapasitas (default 200 entri)
func NewMemoryCache(cleanupInterval time.Duration, maxItems ...int) *MemoryCache {
	limit := 200
	if len(maxItems) > 0 && maxItems[0] > 0 {
		limit = maxItems[0]
	}
	c := &MemoryCache{
		items:    make(map[string]item),
		maxItems: limit,
	}
	if cleanupInterval > 0 {
		go c.startCleanupTimer(cleanupInterval)
	}
	return c
}

// Set menyimpan nilai ke dalam cache dengan masa berlaku TTL tertentu
func (c *MemoryCache) Set(key string, value interface{}, ttl time.Duration) {
	c.mu.Lock()
	defer c.mu.Unlock()

	now := time.Now().UnixNano()
	if _, exists := c.items[key]; !exists && c.maxItems > 0 && len(c.items) >= c.maxItems {
		// Hapus entri yang sudah kedaluwarsa terlebih dahulu
		for k, it := range c.items {
			if it.expiration > 0 && now > it.expiration {
				delete(c.items, k)
			}
		}
		// Jika masih penuh, evict entri dengan waktu kedaluwarsa paling dekat
		if len(c.items) >= c.maxItems {
			var evictKey string
			var earliestExp int64
			first := true
			for k, it := range c.items {
				if first || it.expiration < earliestExp {
					evictKey = k
					earliestExp = it.expiration
					first = false
				}
			}
			if evictKey != "" {
				delete(c.items, evictKey)
			}
		}
	}

	var exp int64
	if ttl > 0 {
		exp = time.Now().Add(ttl).UnixNano()
	}
	c.items[key] = item{
		value:      value,
		expiration: exp,
	}
}

// Get mengambil nilai dari cache jika masih valid dan belum expired
func (c *MemoryCache) Get(key string) (interface{}, bool) {
	c.mu.RLock()
	it, found := c.items[key]
	if !found {
		c.mu.RUnlock()
		return nil, false
	}
	if it.expiration > 0 && time.Now().UnixNano() > it.expiration {
		c.mu.RUnlock()
		return nil, false
	}
	c.mu.RUnlock()
	return it.value, true
}

// Delete menghapus key tertentu dari cache
func (c *MemoryCache) Delete(key string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	delete(c.items, key)
}

// Clear menghapus seluruh isi cache
func (c *MemoryCache) Clear() {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.items = make(map[string]item)
}

func (c *MemoryCache) startCleanupTimer(interval time.Duration) {
	ticker := time.NewTicker(interval)
	for range ticker.C {
		c.mu.Lock()
		now := time.Now().UnixNano()
		for k, it := range c.items {
			if it.expiration > 0 && now > it.expiration {
				delete(c.items, k)
			}
		}
		c.mu.Unlock()
	}
}
