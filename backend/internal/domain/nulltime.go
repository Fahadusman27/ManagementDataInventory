package domain

import (
	"database/sql"
	"encoding/json"
)

// DateOnly adalah nullable datetime yang di-serialize ke JSON sebagai string "YYYY-MM-DD".
// Digunakan untuk field Tanggal dan TglLHP yang bisa NULL dari SQL Server.
type DateOnly struct {
	sql.NullTime
}

func (d DateOnly) MarshalJSON() ([]byte, error) {
	if !d.Valid {
		return []byte("null"), nil
	}
	return json.Marshal(d.Time.Format("2006-01-02"))
}
