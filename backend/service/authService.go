package service

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"backend/config"
	"backend/model"
	"backend/repository"
)

type AuthService interface {
	Login(ctx context.Context, req model.LoginRequest) (*model.LoginResponse, int, error)
}

type authService struct {
	userRepo  repository.UserRepository
	jwtSecret string
}

func NewAuthService(userRepo repository.UserRepository, jwtSecret string) AuthService {
	return &authService{
		userRepo:  userRepo,
		jwtSecret: jwtSecret,
	}
}

func (s *authService) Login(ctx context.Context, req model.LoginRequest) (*model.LoginResponse, int, error) {
	nomorID := strings.TrimSpace(req.NomorID)
	password := strings.TrimSpace(req.Password)

	if nomorID == "" || password == "" {
		return &model.LoginResponse{
			Status:  "error",
			Message: "Nomor ID dan Password wajib diisi.",
		}, 400, errors.New("nomor ID dan Password wajib diisi")
	}

	user, err := s.userRepo.FindByCredentials(ctx, nomorID, password)
	if err != nil {
		config.LogError("Database error saat autentikasi: %v", err)
		return &model.LoginResponse{
			Status:  "error",
			Message: "Terjadi kesalahan pada server database.",
		}, 500, err
	}

	if user == nil {
		return &model.LoginResponse{
			Status:  "error",
			Message: "Nomor ID atau Password salah.",
		}, 401, errors.New("kredensial tidak valid")
	}

	userDept := strings.ToUpper(strings.TrimSpace(user.KodeDepartemen))

	// Aturan bisnis: Hanya departemen PPIC yang diizinkan mengakses sistem
	if userDept != "PPIC" {
		deptDisplay := userDept
		if deptDisplay == "" {
			deptDisplay = "Non-PPIC / Belum Ditentukan"
		}
		return &model.LoginResponse{
			Status:  "error",
			Message: fmt.Sprintf("Akses Ditolak: Akun Anda terdaftar di departemen '%s'. Hanya personil departemen PPIC yang diizinkan mengakses dashboard ini.", deptDisplay),
		}, 403, errors.New("bukan departemen PPIC")
	}

	// Generate JWT Token (berlaku 24 jam)
	token, err := config.GenerateToken(s.jwtSecret, config.TokenClaims{
		NomorID:    user.NomorID,
		Nama:       user.Nama,
		Departemen: userDept,
		ExpiresAt:  time.Now().Add(24 * time.Hour).Unix(),
	})
	if err != nil {
		config.LogWarn("Gagal generate token: %v", err)
	}

	config.LogInfo("✅ Login berhasil: %s (%s) - Dept: %s", user.Nama, user.NomorID, userDept)
	return &model.LoginResponse{
		Status:  "success",
		Message: fmt.Sprintf("Login berhasil! Selamat datang, %s", user.Nama),
		Data: &model.UserData{
			NomorID:        user.NomorID,
			Nama:           user.Nama,
			KodeDepartemen: userDept,
		},
		Token: token,
	}, 200, nil
}
