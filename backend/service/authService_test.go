package service_test

import (
	"context"
	"testing"

	"backend/config"
	"backend/model"
	"backend/service"
)

type mockUserRepo struct {
	user *model.User
	err  error
}

func (m *mockUserRepo) FindByCredentials(ctx context.Context, nomorID, password string) (*model.User, error) {
	if m.err != nil {
		return nil, m.err
	}
	if m.user != nil && m.user.NomorID == nomorID {
		return m.user, nil
	}
	return nil, nil
}

func TestAuthService_Login_Success(t *testing.T) {
	mockRepo := &mockUserRepo{
		user: &model.User{
			NomorID:        "12345",
			Nama:           "Budi PPIC",
			KodeDepartemen: "PPIC",
		},
	}

	authSvc := service.NewAuthService(mockRepo, "test-secret")
	resp, code, err := authSvc.Login(context.Background(), model.LoginRequest{
		NomorID:  "12345",
		Password: "password",
	})

	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}
	if code != 200 {
		t.Fatalf("Expected status 200, got %d", code)
	}
	if resp.Status != "success" {
		t.Errorf("Expected status success, got %s", resp.Status)
	}
	if resp.Token == "" {
		t.Errorf("Expected token to be generated, got empty string")
	}

	// Validasi klaim token
	claims, err := config.ValidateToken("test-secret", resp.Token)
	if err != nil {
		t.Fatalf("Token validation failed: %v", err)
	}
	if claims.NomorID != "12345" || claims.Departemen != "PPIC" {
		t.Errorf("Unexpected token claims: %+v", claims)
	}
}

func TestAuthService_Login_ForbiddenNonPPIC(t *testing.T) {
	mockRepo := &mockUserRepo{
		user: &model.User{
			NomorID:        "99999",
			Nama:           "User Non-PPIC",
			KodeDepartemen: "FINANCE",
		},
	}

	authSvc := service.NewAuthService(mockRepo, "test-secret")
	resp, code, err := authSvc.Login(context.Background(), model.LoginRequest{
		NomorID:  "99999",
		Password: "password",
	})

	if err == nil {
		t.Fatalf("Expected error for non-PPIC user, got nil")
	}
	if code != 403 {
		t.Fatalf("Expected status 403 Forbidden, got %d", code)
	}
	if resp.Status != "error" {
		t.Errorf("Expected status error, got %s", resp.Status)
	}
}

func TestAuthService_Login_InvalidCredentials(t *testing.T) {
	mockRepo := &mockUserRepo{user: nil}

	authSvc := service.NewAuthService(mockRepo, "test-secret")
	_, code, err := authSvc.Login(context.Background(), model.LoginRequest{
		NomorID:  "wrong",
		Password: "wrong",
	})

	if err == nil {
		t.Fatalf("Expected error for invalid credentials, got nil")
	}
	if code != 401 {
		t.Fatalf("Expected status 401 Unauthorized, got %d", code)
	}
}
