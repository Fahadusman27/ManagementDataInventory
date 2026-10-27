package repository

import (
	"context"
	"database/sql"
	"fmt"
	"strings"

	"backend/model"
)

type UserRepository interface {
	FindByCredentials(ctx context.Context, nomorID, password string) (*model.User, error)
}

type userRepository struct {
	db *sql.DB
}

func NewUserRepository(db *sql.DB) UserRepository {
	return &userRepository{db: db}
}

func (r *userRepository) FindByCredentials(ctx context.Context, nomorID, password string) (*model.User, error) {
	query := `
		SELECT TOP 1
			RTRIM(LTRIM(NomorID)) AS NomorID,
			RTRIM(LTRIM(ISNULL(Nama, ''))) AS Nama,
			RTRIM(LTRIM(ISNULL(KodeDepartemen, ''))) AS KodeDepartemen
		FROM adi_persons.dbo.Karyawan_copy1
		WHERE RTRIM(LTRIM(NomorID)) = @p1 AND RTRIM(LTRIM(Password)) = @p2
	`

	var user model.User
	err := r.db.QueryRowContext(ctx, query,
		sql.Named("p1", strings.TrimSpace(nomorID)),
		sql.Named("p2", strings.TrimSpace(password)),
	).Scan(&user.NomorID, &user.Nama, &user.KodeDepartemen)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil // user tidak ditemukan
		}
		return nil, fmt.Errorf("database query error: %w", err)
	}

	return &user, nil
}
