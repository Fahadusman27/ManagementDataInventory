package http

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strings"
)

// LoginRequest merepresentasikan payload login dari frontend
type LoginRequest struct {
	NomorID        string `json:"nomorID"`
	Password       string `json:"password"`
	KodeDepartemen string `json:"kodeDepartemen"`
	IsPPIC         bool   `json:"isPPIC"`
}

// LoginResponse format response standar JSON untuk login
type LoginResponse struct {
	Status  string      `json:"status"`
	Message string      `json:"message"`
	Data    interface{} `json:"data,omitempty"`
}

// UserData data user yang dikembalikan saat berhasil login
type UserData struct {
	NomorID        string `json:"nomorID"`
	Nama           string `json:"nama"`
	KodeDepartemen string `json:"kodeDepartemen"`
}

// HandleLogin memvalidasi otentikasi akun karyawan dari database adi_persons.dbo.Karyawan_copy1
// Sesuai requirement: Hanya personil dengan KodeDepartemen 'PPIC' yang diizinkan untuk login.
func (h *InventoryHandler) HandleLogin(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		json.NewEncoder(w).Encode(LoginResponse{
			Status:  "error",
			Message: "Metode request tidak diizinkan. Gunakan POST.",
		})
		return
	}

	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(LoginResponse{
			Status:  "error",
			Message: "Format payload login tidak valid.",
		})
		return
	}

	nomorID := strings.TrimSpace(req.NomorID)
	password := strings.TrimSpace(req.Password)

	if nomorID == "" || password == "" {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(LoginResponse{
			Status:  "error",
			Message: "Nomor ID dan Password wajib diisi.",
		})
		return
	}

	// Query ke database adi_persons.dbo.Karyawan_copy1 menggunakan parameter terikat (safe dari SQL Injection)
	// Kolom yang digunakan: NomorID, Password, KodeDepartemen, serta Nama untuk identitas
	query := `
		SELECT TOP 1
			RTRIM(LTRIM(NomorID)) AS NomorID,
			RTRIM(LTRIM(ISNULL(Nama, ''))) AS Nama,
			RTRIM(LTRIM(ISNULL(KodeDepartemen, ''))) AS KodeDepartemen
		FROM adi_persons.dbo.Karyawan_copy1
		WHERE RTRIM(LTRIM(NomorID)) = @p1 AND RTRIM(LTRIM(Password)) = @p2
	`

	var user UserData
	err := h.db.QueryRow(query, sql.Named("p1", nomorID), sql.Named("p2", password)).Scan(
		&user.NomorID,
		&user.Nama,
		&user.KodeDepartemen,
	)

	if err == sql.ErrNoRows {
		w.WriteHeader(http.StatusUnauthorized)
		json.NewEncoder(w).Encode(LoginResponse{
			Status:  "error",
			Message: "Nomor ID atau Password salah.",
		})
		return
	} else if err != nil {
		log.Printf("❌ Database error saat login: %v", err)
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(LoginResponse{
			Status:  "error",
			Message: "Terjadi kesalahan pada server database.",
		})
		return
	}

	userDept := strings.ToUpper(strings.TrimSpace(user.KodeDepartemen))

	// Pengecekan aturan bisnis:
	// Verifikasi apakah pengguna yang login memiliki kode departemen PPIC.
	// Jika PPIC -> diizinkan login.
	// Jika selain PPIC -> tolak akses dengan pesan error.
	if userDept != "PPIC" {
		w.WriteHeader(http.StatusForbidden)
		deptDisplay := userDept
		if deptDisplay == "" {
			deptDisplay = "Non-PPIC / Belum Ditentukan"
		}
		json.NewEncoder(w).Encode(LoginResponse{
			Status:  "error",
			Message: fmt.Sprintf("Akses Ditolak: Akun Anda terdaftar di departemen '%s'. Hanya personil departemen PPIC yang diizinkan mengakses dashboard ini.", deptDisplay),
		})
		return
	}

	// Login Berhasil
	log.Printf("✅ Login berhasil: %s (%s) - Dept: %s", user.Nama, user.NomorID, userDept)
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(LoginResponse{
		Status:  "success",
		Message: fmt.Sprintf("Login berhasil! Selamat datang, %s", user.Nama),
		Data: UserData{
			NomorID:        user.NomorID,
			Nama:           user.Nama,
			KodeDepartemen: userDept,
		},
	})
}
