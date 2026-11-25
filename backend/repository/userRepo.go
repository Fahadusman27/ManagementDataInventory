package repository

import (
	"context"
	"database/sql"
	"fmt"
	"strings"

	"backend/model"
)

type UserRepository interface {
	FindByNomorID(ctx context.Context, nomorID string) (*model.User, error)
}

type userRepository struct {
	db *sql.DB
}

func NewUserRepository(db *sql.DB) UserRepository {
	return &userRepository{db: db}
}

func (r *userRepository) FindByNomorID(ctx context.Context, nomorID string) (*model.User, error) {
	query := `
		SELECT TOP 1
			RTRIM(LTRIM(NomorID)) AS NomorID,
			RTRIM(LTRIM(ISNULL(Nama, ''))) AS Nama,
			RTRIM(LTRIM(ISNULL(KodeDepartemen, ''))) AS KodeDepartemen,
			RTRIM(LTRIM(ISNULL(Password, ''))) AS PasswordHash
		FROM adi_persons.dbo.karyawan
		WHERE RTRIM(LTRIM(NomorID)) = @p1
	`

	var user model.User
	err := r.db.QueryRowContext(ctx, query,
		sql.Named("p1", strings.TrimSpace(nomorID)),
	).Scan(&user.NomorID, &user.Nama, &user.KodeDepartemen, &user.PasswordHash)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil // user tidak ditemukan
		}
		return nil, fmt.Errorf("database query error: %w", err)
	}

	return &user, nil
}
