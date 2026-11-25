package service

import (
	"context"
	"fmt"
	"strings"
	"time"

	"backend/model"
	"backend/pkg/logger"
	"backend/pkg/token"
	"backend/repository"

	"golang.org/x/crypto/bcrypt"
)

type AuthService interface {
	Login(ctx context.Context, req model.LoginRequest) (*model.AuthLoginResult, error)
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

func (s *authService) Login(ctx context.Context, req model.LoginRequest) (*model.AuthLoginResult, error) {
	nomorID := strings.TrimSpace(req.NomorID)
	password := strings.TrimSpace(req.Password)

	if nomorID == "" || password == "" {
		return nil, NewDomainError(ErrValidation, "Nomor ID dan Password wajib diisi.", nil)
	}

	user, err := s.userRepo.FindByNomorID(ctx, nomorID)
	if err != nil {
		logger.LogError("Database error saat autentikasi: %v", err)
		return nil, NewDomainError(ErrInternal, "Terjadi kesalahan pada server database.", err)
	}

	if user == nil || !verifyPasswordHash(user.PasswordHash, password) {
		return nil, NewDomainError(ErrInvalidCredentials, "Nomor ID atau Password salah.", nil)
	}

	userDept := strings.ToUpper(strings.TrimSpace(user.KodeDepartemen))

	// Aturan bisnis: Hanya departemen PPIC yang diizinkan mengakses sistem
	if userDept != "PPIC" {
		deptDisplay := userDept
		if deptDisplay == "" {
			deptDisplay = "Non-PPIC / Belum Ditentukan"
		}
		return nil, NewDomainError(
			ErrForbiddenDepartment,
			fmt.Sprintf("Akses Ditolak: Akun Anda terdaftar di departemen '%s'. Hanya personil departemen PPIC yang diizinkan mengakses dashboard ini.", deptDisplay),
			nil,
		)
	}

	// Generate JWT Token (berlaku 24 jam)
	jwtToken, err := token.GenerateToken(s.jwtSecret, token.Claims{
		NomorID:    user.NomorID,
		Nama:       user.Nama,
		Departemen: userDept,
		ExpiresAt:  time.Now().Add(24 * time.Hour).Unix(),
	})
	if err != nil || jwtToken == "" {
		logger.LogError("Gagal generate token: %v", err)
		return nil, NewDomainError(ErrInternal, "Gagal membuat sesi autentikasi.", err)
	}

	logger.LogInfo("✅ Login berhasil: %s (%s) - Dept: %s", user.Nama, user.NomorID, userDept)
	return &model.AuthLoginResult{
		Message: fmt.Sprintf("Login berhasil! Selamat datang, %s", user.Nama),
		User: model.UserData{
			NomorID:        user.NomorID,
			Nama:           user.Nama,
			KodeDepartemen: userDept,
		},
		Token: jwtToken,
	}, nil
}

func verifyPasswordHash(storedHash, plainPassword string) bool {
	hash := strings.TrimSpace(storedHash)
	if hash == "" || plainPassword == "" {
		return false
	}
	// Normalisasi prefix PHP/legacy $2y$ ke $2a$ agar kompatibel dengan x/crypto/bcrypt
	if strings.HasPrefix(hash, "$2y$") {
		hash = "$2a$" + hash[4:]
	}
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(plainPassword)) == nil
}
