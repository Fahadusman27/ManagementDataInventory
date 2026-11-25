package middleware

import (
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

type rateBucket struct {
	count     int
	expiresAt time.Time
}

// RateLimiter membatasi jumlah aksi per key dalam jendela waktu tertentu (thread-safe).
type RateLimiter struct {
	mu          sync.Mutex
	buckets     map[string]*rateBucket
	maxRequests int
	window      time.Duration
}

// NewRateLimiter membuat rate limiter baru dengan batas maxRequests per window.
func NewRateLimiter(maxRequests int, window time.Duration) *RateLimiter {
	rl := &RateLimiter{
		buckets:     make(map[string]*rateBucket),
		maxRequests: maxRequests,
		window:      window,
	}
	go func() {
		ticker := time.NewTicker(window)
		defer ticker.Stop()
		for range ticker.C {
			now := time.Now()
			rl.mu.Lock()
			for k, b := range rl.buckets {
				if now.After(b.expiresAt) {
					delete(rl.buckets, k)
				}
			}
			rl.mu.Unlock()
		}
	}()
	return rl
}

// Allow memeriksa dan mencatat 1 percobaan untuk key; mengembalikan false jika melebihi batas.
func (rl *RateLimiter) Allow(key string) bool {
	if rl == nil || rl.maxRequests <= 0 {
		return true
	}
	now := time.Now()
	rl.mu.Lock()
	defer rl.mu.Unlock()

	b, ok := rl.buckets[key]
	if !ok || now.After(b.expiresAt) {
		rl.buckets[key] = &rateBucket{
			count:     1,
			expiresAt: now.Add(rl.window),
		}
		return true
	}
	if b.count >= rl.maxRequests {
		return false
	}
	b.count++
	return true
}

// IsLimited memeriksa apakah key sudah mencapai batas tanpa menambah counter.
func (rl *RateLimiter) IsLimited(key string) bool {
	if rl == nil || rl.maxRequests <= 0 {
		return false
	}
	now := time.Now()
	rl.mu.Lock()
	defer rl.mu.Unlock()

	b, ok := rl.buckets[key]
	if !ok || now.After(b.expiresAt) {
		return false
	}
	return b.count >= rl.maxRequests
}

// RecordFailure mencatat percobaan gagal untuk key.
func (rl *RateLimiter) RecordFailure(key string) {
	rl.Allow(key)
}

// Reset menghapus counter untuk key setelah autentikasi berhasil.
func (rl *RateLimiter) Reset(key string) {
	if rl == nil {
		return
	}
	rl.mu.Lock()
	delete(rl.buckets, key)
	rl.mu.Unlock()
}

// ClientIP mengekstrak IP client langsung dari RemoteAddr tanpa mempercayai header spoofing.
func ClientIP(r *http.Request) string {
	addr := strings.TrimSpace(r.RemoteAddr)
	if addr == "" {
		return "unknown"
	}
	host, _, err := net.SplitHostPort(addr)
	if err != nil {
		return addr
	}
	return host
}
