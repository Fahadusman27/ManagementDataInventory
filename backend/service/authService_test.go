package service_test

import (
	"context"
	"errors"
	"testing"

	"backend/model"
	"backend/pkg/token"
	"backend/service"

	"golang.org/x/crypto/bcrypt"
)

type mockUserRepo struct {
	user *model.User
	err  error
}

func (m *mockUserRepo) FindByNomorID(ctx context.Context, nomorID string) (*model.User, error) {
	if m.err != nil {
		return nil, m.err
	}
	if m.user != nil && m.user.NomorID == nomorID {
		return m.user, nil
	}
	return nil, nil
}

func mustHashPassword(t *testing.T, plain string) string {
	t.Helper()
	h, err := bcrypt.GenerateFromPassword([]byte(plain), bcrypt.MinCost)
	if err != nil {
		t.Fatalf("Failed to hash test password: %v", err)
	}
	return string(h)
}

func TestAuthService_Login_Success(t *testing.T) {
	mockRepo := &mockUserRepo{
		user: &model.User{
			NomorID:        "12345",
			Nama:           "Budi PPIC",
			KodeDepartemen: "PPIC",
			PasswordHash:   mustHashPassword(t, "password"),
		},
	}

	authSvc := service.NewAuthService(mockRepo, "test-secret")
	res, err := authSvc.Login(context.Background(), model.LoginRequest{
		NomorID:  "12345",
		Password: "password",
	})
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}
	if res.Token == "" {
		t.Errorf("Expected token to be generated, got empty string")
	}

	claims, err := token.ValidateToken("test-secret", res.Token)
	if err != nil {
		t.Fatalf("Token validation failed: %v", err)
	}
	if claims.NomorID != "12345" || claims.Departemen != "PPIC" {
		t.Errorf("Unexpected token claims: %+v", claims)
	}
}

func TestAuthService_Login_WrongPasswordHash(t *testing.T) {
	mockRepo := &mockUserRepo{
		user: &model.User{
			NomorID:        "12345",
			Nama:           "Budi PPIC",
			KodeDepartemen: "PPIC",
			PasswordHash:   mustHashPassword(t, "password-benar"),
		},
	}

	authSvc := service.NewAuthService(mockRepo, "test-secret")
	_, err := authSvc.Login(context.Background(), model.LoginRequest{
		NomorID:  "12345",
		Password: "password-salah",
	})

	if !errors.Is(err, service.ErrInvalidCredentials) {
		t.Fatalf("Expected ErrInvalidCredentials, got %v", err)
	}
}

func TestAuthService_Login_ForbiddenNonPPIC(t *testing.T) {
	mockRepo := &mockUserRepo{
		user: &model.User{
			NomorID:        "99999",
			Nama:           "User Non-PPIC",
			KodeDepartemen: "FINANCE",
			PasswordHash:   mustHashPassword(t, "password"),
		},
	}

	authSvc := service.NewAuthService(mockRepo, "test-secret")
	_, err := authSvc.Login(context.Background(), model.LoginRequest{
		NomorID:  "99999",
		Password: "password",
	})

	if !errors.Is(err, service.ErrForbiddenDepartment) {
		t.Fatalf("Expected ErrForbiddenDepartment, got %v", err)
	}
}

func TestAuthService_Login_InvalidCredentials(t *testing.T) {
	mockRepo := &mockUserRepo{user: nil}

	authSvc := service.NewAuthService(mockRepo, "test-secret")
	_, err := authSvc.Login(context.Background(), model.LoginRequest{
		NomorID:  "wrong",
		Password: "wrong",
	})

	if !errors.Is(err, service.ErrInvalidCredentials) {
		t.Fatalf("Expected ErrInvalidCredentials, got %v", err)
	}
}
