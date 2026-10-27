package service

import (
	"context"
	"errors"

	"backend/model"
	"backend/repository"
)

type UserService interface {
	GetUserByID(ctx context.Context, nomorID string) (*model.User, error)
}

type userService struct {
	userRepo repository.UserRepository
}

func NewUserService(userRepo repository.UserRepository) UserService {
	return &userService{userRepo: userRepo}
}

func (s *userService) GetUserByID(ctx context.Context, nomorID string) (*model.User, error) {
	if nomorID == "" {
		return nil, errors.New("nomorID tidak boleh kosong")
	}
	// Di sistem legacy, kredensial dicek saat login
	return &model.User{
		NomorID: nomorID,
	}, nil
}
