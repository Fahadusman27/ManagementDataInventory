package http

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sort"
	"strings"
	"sync"
	"time"

	"backend/internal/domain"
	"backend/internal/service"
	"backend/pkg/cache"
)

type flightCall struct {
	wg  sync.WaitGroup
	val interface{}
	err error
}

type InventoryHandler struct {
	db       *sql.DB
	cache    *cache.MemoryCache
	flightMu sync.Mutex
	inFlight map[string]*flightCall
}

// Alias untuk kompatibilitas jika masih ada yang memanggil SyncHandler
type SyncHandler = InventoryHandler

func NewInventoryHandler(db *sql.DB) *InventoryHandler {
	return &InventoryHandler{
		db:       db,
		cache:    cache.NewMemoryCache(5 * time.Minute),
		inFlight: make(map[string]*flightCall),
	}
}

func NewSyncHandler(db *sql.DB) *InventoryHandler {
	return NewInventoryHandler(db)
}

// GetDefaultDateRange menghitung rentang tanggal default (sama dengan aturan defaultRange di frontend):
// - Jika tanggal 1: tanggal 1 bulan sebelumnya s/d akhir bulan sebelumnya
// - Selain tanggal 1: tanggal 1 bulan berjalan s/d kemarin (atau hari ini jika H-1 < start)
func GetDefaultDateRange() (time.Time, time.Time) {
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

// StartCacheWarmer menjalankan background goroutine untuk otomatis memanaskan (pre-warm)
// dan me-refresh cache data default di background agar pengguna selalu mendapatkan response < 50ms.
func (h *InventoryHandler) StartCacheWarmer(refreshInterval time.Duration) {
	go func() {
		// Beri jeda 2 detik setelah server booting sebelum pre-warm dimulai
		time.Sleep(2 * time.Second)
		h.warmDefaultCaches()

		ticker := time.NewTicker(refreshInterval)
		defer ticker.Stop()

		for range ticker.C {
			h.warmDefaultCaches()
		}
	}()
}

func (h *InventoryHandler) warmDefaultCaches() {
	start, end := GetDefaultDateRange()
	log.Printf("🔥 [Cache Warmer] Memulai pre-warming cache default (%s s/d %s)...",
		start.Format("2006-01-02"), end.Format("2006-01-02"))

	var wg sync.WaitGroup
	wg.Add(3)

	go func() {
		defer wg.Done()
		t0 := time.Now()
		_, _, err := h.getCachedFGRoll(start, end)
		if err != nil {
			log.Printf("⚠️ [Cache Warmer] Gagal pre-warm FG Roll: %v", err)
		} else {
			log.Printf("✅ [Cache Warmer] FG Roll siap di memori (%v)", time.Since(t0))
		}
	}()

	go func() {
		defer wg.Done()
		t0 := time.Now()
		_, _, err := h.getCachedFGSheeter(start, end)
		if err != nil {
			log.Printf("⚠️ [Cache Warmer] Gagal pre-warm FG Sheeter: %v", err)
		} else {
			log.Printf("✅ [Cache Warmer] FG Sheeter siap di memori (%v)", time.Since(t0))
		}
	}()

	go func() {
		defer wg.Done()
		t0 := time.Now()
		_, _, err := h.getCachedStockBarang(start, end, "B")
		if err != nil {
			log.Printf("⚠️ [Cache Warmer] Gagal pre-warm Stock Barang: %v", err)
		} else {
			log.Printf("✅ [Cache Warmer] Stock Barang siap di memori (%v)", time.Since(t0))
		}
	}()

	wg.Wait()
	log.Printf("🚀 [Cache Warmer] Seluruh data default sudah siap di RAM! User akan mendapatkan response instan (< 10 ms).")
}

func (h *InventoryHandler) getCachedStockBarang(start, end time.Time, tipe string) ([]domain.StockBarang, bool, error) {
	key := fmt.Sprintf("stock_barang:%s:%s:%s", start.Format("2006-01-02"), end.Format("2006-01-02"), tipe)
	if h.cache != nil {
		if val, found := h.cache.Get(key); found {
			if data, ok := val.([]domain.StockBarang); ok {
				return data, true, nil
			}
		}
	}

	h.flightMu.Lock()
	if h.inFlight == nil {
		h.inFlight = make(map[string]*flightCall)
	}
	if c, ok := h.inFlight[key]; ok {
		h.flightMu.Unlock()
		c.wg.Wait()
		if c.err != nil {
			return nil, false, c.err
		}
		if data, ok := c.val.([]domain.StockBarang); ok {
			return data, true, nil
		}
		return nil, false, fmt.Errorf("invalid cached type")
	}

	c := new(flightCall)
	c.wg.Add(1)
	h.inFlight[key] = c
	h.flightMu.Unlock()

	data, err := service.GetStockBarang(h.db, start, end, tipe)
	c.val = data
	c.err = err

	if err == nil && h.cache != nil && len(data) > 0 {
		h.cache.Set(key, data, 45*time.Minute)
	}

	h.flightMu.Lock()
	delete(h.inFlight, key)
	h.flightMu.Unlock()

	c.wg.Done()

	if err != nil {
		return nil, false, err
	}
	return data, false, nil
}

func (h *InventoryHandler) getCachedFGRoll(start, end time.Time) ([]domain.InventoryFGRoll, bool, error) {
	key := fmt.Sprintf("fg_roll:%s:%s", start.Format("2006-01-02"), end.Format("2006-01-02"))
	if h.cache != nil {
		if val, found := h.cache.Get(key); found {
			if data, ok := val.([]domain.InventoryFGRoll); ok {
				return data, true, nil
			}
		}
	}

	h.flightMu.Lock()
	if h.inFlight == nil {
		h.inFlight = make(map[string]*flightCall)
	}
	if c, ok := h.inFlight[key]; ok {
		h.flightMu.Unlock()
		c.wg.Wait()
		if c.err != nil {
			return nil, false, c.err
		}
		if data, ok := c.val.([]domain.InventoryFGRoll); ok {
			return data, true, nil
		}
		return nil, false, fmt.Errorf("invalid cached type")
	}

	c := new(flightCall)
	c.wg.Add(1)
	h.inFlight[key] = c
	h.flightMu.Unlock()

	data, err := service.GetInventoryFGRoll(h.db, start, end)
	c.val = data
	c.err = err

	if err == nil && h.cache != nil && len(data) > 0 {
		h.cache.Set(key, data, 45*time.Minute)
	}

	h.flightMu.Lock()
	delete(h.inFlight, key)
	h.flightMu.Unlock()

	c.wg.Done()

	if err != nil {
		return nil, false, err
	}
	return data, false, nil
}

func (h *InventoryHandler) getCachedFGSheeter(start, end time.Time) ([]domain.InventoryFGSheeter, bool, error) {
	key := fmt.Sprintf("fg_sheeter:%s:%s", start.Format("2006-01-02"), end.Format("2006-01-02"))
	if h.cache != nil {
		if val, found := h.cache.Get(key); found {
			if data, ok := val.([]domain.InventoryFGSheeter); ok {
				return data, true, nil
			}
		}
	}

	h.flightMu.Lock()
	if h.inFlight == nil {
		h.inFlight = make(map[string]*flightCall)
	}
	if c, ok := h.inFlight[key]; ok {
		h.flightMu.Unlock()
		c.wg.Wait()
		if c.err != nil {
			return nil, false, c.err
		}
		if data, ok := c.val.([]domain.InventoryFGSheeter); ok {
			return data, true, nil
		}
		return nil, false, fmt.Errorf("invalid cached type")
	}

	c := new(flightCall)
	c.wg.Add(1)
	h.inFlight[key] = c
	h.flightMu.Unlock()

	data, err := service.GetInventoryFGSheeter(h.db, start, end)
	c.val = data
	c.err = err

	if err == nil && h.cache != nil && len(data) > 0 {
		h.cache.Set(key, data, 45*time.Minute)
	}

	h.flightMu.Lock()
	delete(h.inFlight, key)
	h.flightMu.Unlock()

	c.wg.Done()

	if err != nil {
		return nil, false, err
	}
	return data, false, nil
}

// HandleClearCache menghapus seluruh cache memori backend
func (h *InventoryHandler) HandleClearCache(w http.ResponseWriter, r *http.Request) {
	if h.cache != nil {
		h.cache.Clear()
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":  "success",
		"message": "Seluruh cache memori berhasil dibersihkan",
	})
}

// parseDateRange membaca dari_tanggal dan sampai_tanggal dari query URL
func parseDateRange(r *http.Request) (time.Time, time.Time, error) {
	q := r.URL.Query()
	dariStr := strings.TrimSpace(q.Get("dari_tanggal"))
	sampaiStr := strings.TrimSpace(q.Get("sampai_tanggal"))

	if sampaiStr == "" {
		sampaiStr = time.Now().Format("2006-01-02")
	}
	if dariStr == "" {
		dariStr = time.Date(2023, 1, 1, 0, 0, 0, 0, time.UTC).Format("2006-01-02")
	}

	start, err1 := time.Parse("2006-01-02", dariStr)
	end, err2 := time.Parse("2006-01-02", sampaiStr)
	if err1 != nil || err2 != nil {
		return time.Time{}, time.Time{}, http.ErrNotSupported
	}

	return start, end, nil
}

// HandleGetStockHarian mengambil data Stock Barang dari SP P_StockBarang
func (h *InventoryHandler) HandleGetStockHarian(w http.ResponseWriter, r *http.Request) {
	start, end, err := parseDateRange(r)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{
			"status": "error",
			"error":  "Format tanggal salah. Gunakan format YYYY-MM-DD (contoh: ?dari_tanggal=2023-01-01&sampai_tanggal=2023-01-31&tipe=B)",
		})
		return
	}

	tipe := strings.TrimSpace(r.URL.Query().Get("tipe"))
	if tipe == "" {
		tipe = "B" // Default tipe B (Raw Material)
	}

	data, hit, err := h.getCachedStockBarang(start, end, tipe)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":  "error",
			"message": "Gagal memanggil P_StockBarang: " + err.Error(),
		})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	if hit {
		w.Header().Set("X-Cache", "HIT")
	} else {
		w.Header().Set("X-Cache", "MISS")
	}
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":  "success",
		"message": "Data Stock Barang berhasil diambil",
		"filter": map[string]string{
			"dari_tanggal":   start.Format("2006-01-02"),
			"sampai_tanggal": end.Format("2006-01-02"),
			"tipe":           tipe,
		},
		"total": len(data),
		"data":  data,
	})
}

// HandleGetFGRoll mengambil data Finished Goods Roll dari SP P_InventoryFG_Roll
func (h *InventoryHandler) HandleGetFGRoll(w http.ResponseWriter, r *http.Request) {
	start, end, err := parseDateRange(r)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{
			"status": "error",
			"error":  "Format tanggal salah. Gunakan format YYYY-MM-DD (contoh: ?dari_tanggal=2023-01-01&sampai_tanggal=2023-01-31)",
		})
		return
	}

	data, hit, err := h.getCachedFGRoll(start, end)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":  "error",
			"message": "Gagal memanggil P_InventoryFG_Roll: " + err.Error(),
		})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	if hit {
		w.Header().Set("X-Cache", "HIT")
	} else {
		w.Header().Set("X-Cache", "MISS")
	}
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":  "success",
		"message": "Data Inventory FG Roll berhasil diambil",
		"filter": map[string]string{
			"dari_tanggal":   start.Format("2006-01-02"),
			"sampai_tanggal": end.Format("2006-01-02"),
		},
		"total": len(data),
		"data":  data,
	})
}

// HandleGetFGSheeter mengambil data Finished Goods Sheeter dari SP P_InventoryFG_Sheeter
func (h *InventoryHandler) HandleGetFGSheeter(w http.ResponseWriter, r *http.Request) {
	start, end, err := parseDateRange(r)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{
			"status": "error",
			"error":  "Format tanggal salah. Gunakan format YYYY-MM-DD (contoh: ?dari_tanggal=2023-01-01&sampai_tanggal=2023-01-31)",
		})
		return
	}

	data, hit, err := h.getCachedFGSheeter(start, end)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":  "error",
			"message": "Gagal memanggil P_InventoryFG_Sheeter: " + err.Error(),
		})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	if hit {
		w.Header().Set("X-Cache", "HIT")
	} else {
		w.Header().Set("X-Cache", "MISS")
	}
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":  "success",
		"message": "Data Inventory FG Sheeter berhasil diambil",
		"filter": map[string]string{
			"dari_tanggal":   start.Format("2006-01-02"),
			"sampai_tanggal": end.Format("2006-01-02"),
		},
		"total": len(data),
		"data":  data,
	})
}

// HandleGetDashboardSummary menggabungkan ringkasan FG Roll, FG Sheeter, dan Raw Material dari database
func (h *InventoryHandler) HandleGetDashboardSummary(w http.ResponseWriter, r *http.Request) {
	start, end, err := parseDateRange(r)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{
			"status": "error",
			"error":  "Format tanggal salah. Gunakan format YYYY-MM-DD",
		})
		return
	}

	// Jalankan ketiga query secara PARALEL dengan goroutines
	var (
		rolls    []domain.InventoryFGRoll
		sheeters []domain.InventoryFGSheeter
		rawMats  []domain.StockBarang
		wg       sync.WaitGroup
	)

	wg.Add(3)
	go func() {
		defer wg.Done()
		rolls, _, _ = h.getCachedFGRoll(start, end)
	}()
	go func() {
		defer wg.Done()
		sheeters, _, _ = h.getCachedFGSheeter(start, end)
	}()
	go func() {
		defer wg.Done()
		rawMats, _, _ = h.getCachedStockBarang(start, end, "B")
	}()
	wg.Wait()

	startDateStr := start.Format("2006-01-02")
	endDateStr := end.Format("2006-01-02")

	var stockRollKg, rollInKg, rollOutKg float64
	var stockSheeterKg, sheeterInKg, sheeterOutKg float64
	var stockRawMaterial float64

	var activities []domain.DashboardActivity

	// Cari tanggal mutasi terbaru dalam data Roll dalam rentang tanggal
	var maxRollDate time.Time
	for _, rItem := range rolls {
		tStr := rItem.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}
		if rItem.Tanggal.Time.After(maxRollDate) {
			maxRollDate = rItem.Tanggal.Time
		}
		inKg := (rItem.In_PRD.Float64 + rItem.In_UDG.Float64 + rItem.In_POT.Float64 + rItem.In_RET.Float64)
		outKg := (rItem.Out_SALE.Float64 + rItem.Out_UDG.Float64 + rItem.Out_POT.Float64 + rItem.Out_BON.Float64)
		rollInKg += inKg
		rollOutKg += outKg
	}
	for _, rItem := range rolls {
		tStr := rItem.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}
		if rItem.Tanggal.Time.Equal(maxRollDate) {
			stockRollKg += rItem.EndStock.Float64
		}
		kode := rItem.NoRoll.String
		if kode == "" {
			kode = rItem.KodeKertas.String
		}
		nama := rItem.NamaProdukPPIC.String
		if nama == "" {
			nama = "Produk Roll"
		}
		activities = append(activities, domain.DashboardActivity{
			Tanggal:  tStr,
			Kode:     kode,
			Nama:     nama,
			Kategori: "FG Roll",
			Qty:      rItem.EndStock.Float64,
			Satuan:   "kg",
			Tipe:     "Roll Stock",
		})
	}

	// Cari tanggal mutasi terbaru dalam data Sheeter dalam rentang tanggal
	var maxSheeterDate time.Time
	for _, sItem := range sheeters {
		tStr := sItem.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}
		if sItem.Tanggal.Time.After(maxSheeterDate) {
			maxSheeterDate = sItem.Tanggal.Time
		}
		inKg := (sItem.InPRD_Kg.Float64 + sItem.InUDG_Kg.Float64 + sItem.InRET_Kg.Float64)
		outKg := (sItem.OutSALE_Kg.Float64 + sItem.OutUDG_Kg.Float64)
		sheeterInKg += inKg
		sheeterOutKg += outKg
	}
	for _, sItem := range sheeters {
		tStr := sItem.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}
		if sItem.Tanggal.Time.Equal(maxSheeterDate) {
			stockSheeterKg += sItem.EndStock_Kg.Float64
		}
		kode := sItem.KodeKemas.String
		if kode == "" {
			kode = sItem.KodeKertas.String
		}
		nama := sItem.NamaProdukPPIC.String
		if nama == "" {
			nama = "Produk Sheeter"
		}
		activities = append(activities, domain.DashboardActivity{
			Tanggal:  tStr,
			Kode:     kode,
			Nama:     nama,
			Kategori: "FG Sheeter",
			Qty:      sItem.EndStock_Kg.Float64,
			Satuan:   "kg",
			Tipe:     "Sheeter Stock",
		})
	}

	// Raw Material
	var maxRawDate time.Time
	for _, rm := range rawMats {
		tStr := rm.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}
		if rm.Tanggal.Time.After(maxRawDate) {
			maxRawDate = rm.Tanggal.Time
		}
	}
	for _, rm := range rawMats {
		tStr := rm.Tanggal.Time.Format("2006-01-02")
		if tStr < startDateStr || tStr > endDateStr {
			continue
		}
		if rm.Tanggal.Time.Equal(maxRawDate) {
			stockRawMaterial += rm.Unit.Float64
		}
		kode := rm.ItemID.String
		nama := rm.Nama.String
		if nama == "" {
			nama = "Raw Material"
		}
		activities = append(activities, domain.DashboardActivity{
			Tanggal:  tStr,
			Kode:     kode,
			Nama:     nama,
			Kategori: "Raw Material",
			Qty:      rm.Unit.Float64,
			Satuan:   "unit",
			Tipe:     "Material Stock",
		})
	}

	// Urutkan aktivitas dari tanggal terbaru
	sort.SliceStable(activities, func(i, j int) bool {
		return activities[i].Tanggal > activities[j].Tanggal
	})
	if len(activities) > 20 {
		activities = activities[:20]
	}

	totalFgKg := stockRollKg + stockSheeterKg
	totalInKg := rollInKg + sheeterInKg
	totalOutKg := rollOutKg + sheeterOutKg

	resp := domain.DashboardSummaryData{
		TotalFgKg:           totalFgKg,
		StockRollKg:         stockRollKg,
		StockSheeterKg:      stockSheeterKg,
		StockRawMaterial:    stockRawMaterial,
		TotalInKg:           totalInKg,
		TotalOutKg:          totalOutKg,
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

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":  "success",
		"message": "Dashboard summary berhasil dimuat",
		"filter": map[string]string{
			"dari_tanggal":   start.Format("2006-01-02"),
			"sampai_tanggal": end.Format("2006-01-02"),
		},
		"data": resp,
	})
}

// Backward compatibility methods
func (h *InventoryHandler) HandleSyncStockHarian(w http.ResponseWriter, r *http.Request) {
	h.HandleGetStockHarian(w, r)
}
func (h *InventoryHandler) HandleSyncFGRoll(w http.ResponseWriter, r *http.Request) {
	h.HandleGetFGRoll(w, r)
}
func (h *InventoryHandler) HandleSyncFGSheeter(w http.ResponseWriter, r *http.Request) {
	h.HandleGetFGSheeter(w, r)
}

// ─────────────────────────────────────────────────────────────────────────────
// FG Roll Sub-endpoints (dibutuhkan oleh useFGRollData.js di frontend)
// ─────────────────────────────────────────────────────────────────────────────

// getFilteredFGRollData adalah helper internal: fetch + filter berdasarkan query param
func (h *InventoryHandler) getFilteredFGRollData(r *http.Request) ([]domain.InventoryFGRoll, time.Time, time.Time, error) {
	start, end, err := parseDateRange(r)
	if err != nil {
		return nil, time.Time{}, time.Time{}, err
	}

	data, _, err := h.getCachedFGRoll(start, end)
	if err != nil {
		return nil, time.Time{}, time.Time{}, err
	}

	q := r.URL.Query()

	// Filter produk[]
	produkFilter := q["produk[]"]
	// Filter pm[]
	pmFilter := q["pm[]"]
	// Filter grammature[]
	grammatureFilter := q["grammature[]"]

	if len(produkFilter) == 0 && len(pmFilter) == 0 && len(grammatureFilter) == 0 {
		return data, start, end, nil
	}

	produkSet := make(map[string]bool, len(produkFilter))
	for _, v := range produkFilter {
		produkSet[v] = true
	}
	pmSet := make(map[string]bool, len(pmFilter))
	for _, v := range pmFilter {
		pmSet[v] = true
	}

	var filtered []domain.InventoryFGRoll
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
	return filtered, start, end, nil
}

// HandleGetFGRollSummary — GET /api/v1/fg-roll/summary
// Mengembalikan agregasi kartu ringkasan (begin/end/in/out stock dalam kg dan Rp, jumlah roll)
func (h *InventoryHandler) HandleGetFGRollSummary(w http.ResponseWriter, r *http.Request) {
	data, start, end, err := h.getFilteredFGRollData(r)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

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

	// Cari tanggal terkecil (minDate) dan terbaru (maxDate) untuk BeginStock & EndStock
	var minDate, maxDate time.Time
	for _, row := range data {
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

	// Hitung per-row
	for _, row := range data {
		tStr := row.Tanggal.Time.Format("2006-01-02")
		if tStr < startStr || tStr > endStr {
			continue
		}
		noRoll := row.NoRoll.String

		// Begin stock (ambil dari tanggal terkecil dalam range data)
		if !minDate.IsZero() && row.Tanggal.Time.Equal(minDate) {
			beginKg += row.BeginStock.Float64
			beginRp += row.BeginStockRp.Float64
			if noRoll != "" {
				beginRollSet[noRoll] = true
			}
		}
		// End stock (dari tanggal terbesar)
		if !maxDate.IsZero() && row.Tanggal.Time.Equal(maxDate) {
			endKg += row.EndStock.Float64
			endRp += row.EndStockRp.Float64
			if noRoll != "" {
				endRollSet[noRoll] = true
			}
		}

		// In / Out
		rowIn := row.In_PRD.Float64 + row.In_UDG.Float64 + row.In_POT.Float64 + row.In_RET.Float64
		rowOut := row.Out_SALE.Float64 + row.Out_UDG.Float64 + row.Out_POT.Float64 + row.Out_BON.Float64
		rowInRp := row.In_PRDRp.Float64 + row.In_UDGRp.Float64 + row.In_POTRp.Float64 + row.In_RETRp.Float64
		rowOutRp := row.Out_SALERp.Float64 + row.Out_UDGRp.Float64 + row.Out_POTRp.Float64 + row.Out_BONRp.Float64

		if rowIn > 0 {
			inKg += rowIn
			inRp += rowInRp
			if noRoll != "" {
				inRollSet[noRoll] = true
			}
		}
		if rowOut > 0 {
			outKg += rowOut
			outRp += rowOutRp
			if noRoll != "" {
				outRollSet[noRoll] = true
			}
		}

		// Aged stock
		if strings.Contains(row.UsiaStock.String, ">") || strings.Contains(row.UsiaStock.String, "90") {
			if !maxDate.IsZero() && row.Tanggal.Time.Equal(maxDate) {
				agedKg += row.EndStock.Float64
				agedRp += row.EndStockRp.Float64
				if noRoll != "" {
					agedRollSet[noRoll] = true
				}
			}
		}
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status": "success",
		"data": map[string]interface{}{
			"begin_kg":        beginKg,
			"begin_rp":        beginRp,
			"begin_roll_count": len(beginRollSet),
			"end_kg":          endKg,
			"end_rp":          endRp,
			"end_roll_count":  len(endRollSet),
			"in_kg":           inKg,
			"in_rp":           inRp,
			"in_roll_count":   len(inRollSet),
			"out_kg":          outKg,
			"out_rp":          outRp,
			"out_roll_count":  len(outRollSet),
			"balance_kg":      beginKg + inKg - outKg - endKg,
			"aged_kg":         agedKg,
			"aged_rp":         agedRp,
			"aged_roll_count": len(agedRollSet),
		},
	})
}

// HandleGetFGRollCharts — GET /api/v1/fg-roll/charts
// Mengembalikan data series untuk chart: daily_trend, by_produk, by_pm
func (h *InventoryHandler) HandleGetFGRollCharts(w http.ResponseWriter, r *http.Request) {
	data, start, end, err := h.getFilteredFGRollData(r)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	startStr := start.Format("2006-01-02")
	endStr := end.Format("2006-01-02")

	// ── daily_trend: end stock harian ──────────────────────────────────────
	type DailyEntry struct {
		Date        string  `json:"date"`
		EndQtyKg    float64 `json:"end_qty_kg"`
		ChangeQtyKg float64 `json:"change_qty_kg"`
	}
	dailyMap := map[string]float64{} // date → sum endStock
	for _, row := range data {
		tStr := row.Tanggal.Time.Format("2006-01-02")
		if tStr < startStr || tStr > endStr {
			continue
		}
		dailyMap[tStr] += row.EndStock.Float64
	}
	// Urutkan tanggal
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

	// ── by_produk: komposisi end stock per produk ──────────────────────────
	var maxDate time.Time
	for _, row := range data {
		tStr := row.Tanggal.Time.Format("2006-01-02")
		if tStr < startStr || tStr > endStr {
			continue
		}
		if row.Tanggal.Time.After(maxDate) {
			maxDate = row.Tanggal.Time
		}
	}
	type ByProdukEntry struct {
		Name  string  `json:"name"`
		EndKg float64 `json:"end_kg"`
	}
	produkMap := map[string]float64{}
	pmMap := map[string]float64{}
	gramMap := map[string]float64{}
	for _, row := range data {
		if !row.Tanggal.Time.Equal(maxDate) {
			continue
		}
		nama := row.NamaProdukPPIC.String
		if nama == "" {
			nama = row.KodeKertas.String
		}
		if nama == "" {
			nama = "Unknown"
		}
		produkMap[nama] += row.EndStock.Float64

		pm := row.PM.String
		if pm == "" {
			pm = "Unknown"
		}
		pmMap[pm] += row.EndStock.Float64

		gramKey := fmt.Sprintf("%.0f gsm", row.Grammature.Float64)
		gramMap[gramKey] += row.EndStock.Float64
	}

	buildEntries := func(m map[string]float64) []ByProdukEntry {
		entries := make([]ByProdukEntry, 0, len(m))
		for k, v := range m {
			entries = append(entries, ByProdukEntry{Name: k, EndKg: v})
		}
		sort.Slice(entries, func(i, j int) bool { return entries[i].EndKg > entries[j].EndKg })
		return entries
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status": "success",
		"data": map[string]interface{}{
			"daily_trend": dailyTrend,
			"by_produk":   buildEntries(produkMap),
			"by_pm":       buildEntries(pmMap),
			"by_gram":     buildEntries(gramMap),
		},
	})
}

// HandleGetFGRollTable — GET /api/v1/fg-roll/table
// Mengembalikan data tabel terpage, dengan filter search + sort + pagination
func (h *InventoryHandler) HandleGetFGRollTable(w http.ResponseWriter, r *http.Request) {
	data, start, end, err := h.getFilteredFGRollData(r)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	startStr := start.Format("2006-01-02")
	endStr := end.Format("2006-01-02")

	q := r.URL.Query()
	search := strings.ToLower(strings.TrimSpace(q.Get("search")))
	sortBy := strings.TrimSpace(q.Get("sort_by"))
	if sortBy == "" {
		sortBy = "tanggal"
	}
	sortDir := strings.TrimSpace(q.Get("sort_dir"))
	if sortDir == "" {
		sortDir = "desc"
	}

	pageNum := 1
	limitNum := 50
	if v := q.Get("page"); v != "" {
		fmt.Sscanf(v, "%d", &pageNum)
	}
	if v := q.Get("limit"); v != "" {
		fmt.Sscanf(v, "%d", &limitNum)
	}
	if pageNum < 1 {
		pageNum = 1
	}
	if limitNum < 1 || limitNum > 500 {
		limitNum = 50
	}

	// Filter rentang tanggal & search
	type TableRow struct {
		Tanggal        string  `json:"tanggal"`
		NoRoll         string  `json:"no_roll"`
		NoLHP          string  `json:"no_lhp"`
		TglLHP         string  `json:"tgl_lhp"`
		KodeKertas     string  `json:"kode_kertas"`
		Market         string  `json:"market"`
		Jenis          string  `json:"jenis"`
		Kategori       string  `json:"kategori"`
		PM             string  `json:"pm"`
		NamaProduk     string  `json:"nama_produk"`
		NamaProdukPPIC string  `json:"nama_produk_ppic"`
		Brightness     float64 `json:"brightness"`
		Grammature     float64 `json:"grammature"`
		Lebar          float64 `json:"lebar"`
		SatLebar       string  `json:"sat_lebar"`
		BeginStock     float64 `json:"begin_stock"`
		InPRD          float64 `json:"in_prd"`
		InUDG          float64 `json:"in_udg"`
		InPOT          float64 `json:"in_pot"`
		InRET          float64 `json:"in_ret"`
		OutSALE        float64 `json:"out_sale"`
		OutUDG         float64 `json:"out_udg"`
		OutPOT         float64 `json:"out_pot"`
		OutBON         float64 `json:"out_bon"`
		EndStock       float64 `json:"end_stock"`
		EndStockRp     float64 `json:"end_stock_rp"`
		LokasiRoll     string  `json:"lokasi_roll"`
		DiaCore        float64 `json:"dia_core"`
		SatDiaCore     string  `json:"sat_dia_core"`
		KodeStock      float64 `json:"kode_stock"`
		KodeKhusus     string  `json:"kode_khusus"`
		KodeProblem    string  `json:"kode_problem"`
		Problem        string  `json:"problem"`
		DetailProblem  string  `json:"detail_problem"`
		Description    string  `json:"description"`
		Disclaimer     int64   `json:"disclaimer"`
		Disposisi      int64   `json:"disposisi"`
		Sheeter        int64   `json:"sheeter"`
		UsiaStock      string  `json:"usia_stock"`
		KategoriSale   string  `json:"kategori_sale"`
	}

	filtered := make([]TableRow, 0)
	for _, row := range data {
		tStr := row.Tanggal.Time.Format("2006-01-02")
		if tStr < startStr || tStr > endStr {
			continue
		}
		tglLHPStr := ""
		if row.TglLHP.Valid && row.TglLHP.Time.Year() > 1900 {
			tglLHPStr = row.TglLHP.Time.Format("2006-01-02")
		}
		tr := TableRow{
			Tanggal:        tStr,
			NoRoll:         row.NoRoll.String,
			NoLHP:          row.NoLHP.String,
			TglLHP:         tglLHPStr,
			KodeKertas:     row.KodeKertas.String,
			Market:         row.Market.String,
			Jenis:          row.Jenis.String,
			Kategori:       row.Kategori.String,
			PM:             row.PM.String,
			NamaProduk:     row.NamaProdukPPIC.String,
			NamaProdukPPIC: row.NamaProdukPPIC.String,
			Brightness:     row.Brightness.Float64,
			Grammature:     row.Grammature.Float64,
			Lebar:          row.Lebar.Float64,
			SatLebar:       row.SatLebar.String,
			BeginStock:     row.BeginStock.Float64,
			InPRD:          row.In_PRD.Float64,
			InUDG:          row.In_UDG.Float64,
			InPOT:          row.In_POT.Float64,
			InRET:          row.In_RET.Float64,
			OutSALE:        row.Out_SALE.Float64,
			OutUDG:         row.Out_UDG.Float64,
			OutPOT:         row.Out_POT.Float64,
			OutBON:         row.Out_BON.Float64,
			EndStock:       row.EndStock.Float64,
			EndStockRp:     row.EndStockRp.Float64,
			LokasiRoll:     row.LokasiRoll.String,
			DiaCore:        row.DiaCore.Float64,
			SatDiaCore:     row.SatDiaCore.String,
			KodeStock:      row.KodeStock.Float64,
			KodeKhusus:     row.KodeKhusus.String,
			KodeProblem:    row.KodeProblem.String,
			Problem:        row.Problem.String,
			DetailProblem:  row.DetailProblem.String,
			Description:    row.Description.String,
			Disclaimer:     row.Disclaimer.Int64,
			Disposisi:      row.Disposisi.Int64,
			Sheeter:        row.Sheeter.Int64,
			UsiaStock:      row.UsiaStock.String,
			KategoriSale:   row.KategoriSale.String,
		}

		if search != "" {
			haystack := strings.ToLower(
				tr.NoRoll + " " + tr.NoLHP + " " + tr.KodeKertas + " " + tr.NamaProdukPPIC + " " +
					tr.PM + " " + tr.LokasiRoll + " " + tr.Problem + " " + tr.Market + " " +
					tr.Jenis + " " + tr.Kategori + " " + tr.KodeKhusus + " " + tr.DetailProblem,
			)
			if !strings.Contains(haystack, search) {
				continue
			}
		}
		filtered = append(filtered, tr)
	}

	// Sort
	sort.SliceStable(filtered, func(i, j int) bool {
		a, b := filtered[i], filtered[j]
		var less bool
		switch sortBy {
		case "no_roll":
			less = a.NoRoll < b.NoRoll
		case "nama_produk":
			less = a.NamaProduk < b.NamaProduk
		case "pm":
			less = a.PM < b.PM
		case "end_stock":
			less = a.EndStock < b.EndStock
		case "end_stock_rp":
			less = a.EndStockRp < b.EndStockRp
		case "grammature":
			less = a.Grammature < b.Grammature
		default: // tanggal
			less = a.Tanggal < b.Tanggal
		}
		if sortDir == "desc" {
			return !less
		}
		return less
	})

	// Pagination
	total := len(filtered)
	totalPages := (total + limitNum - 1) / limitNum
	if totalPages == 0 {
		totalPages = 1
	}
	if pageNum > totalPages {
		pageNum = totalPages
	}
	offset := (pageNum - 1) * limitNum
	end2 := offset + limitNum
	if end2 > total {
		end2 = total
	}
	pageData := filtered[offset:end2]

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status": "success",
		"data":   pageData,
		"meta": map[string]interface{}{
			"total":       total,
			"total_pages": totalPages,
			"page":        pageNum,
			"limit":       limitNum,
			"has_next":    pageNum < totalPages,
			"has_prev":    pageNum > 1,
		},
	})
}

