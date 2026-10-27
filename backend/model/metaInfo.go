package model

import (
	"database/sql"
	"encoding/json"
)

// ApiResponse format standar respon JSON untuk API
type ApiResponse struct {
	Status  string      `json:"status"`
	Message string      `json:"message,omitempty"`
	Data    interface{} `json:"data,omitempty"`
	Meta    *MetaInfo   `json:"meta,omitempty"`
}

// MetaInfo menyimpan metadata paginasi atau ringkasan request
type MetaInfo struct {
	Total       int    `json:"total"`
	Category    string `json:"category,omitempty"`
	StartDate   string `json:"startDate,omitempty"`
	EndDate     string `json:"endDate,omitempty"`
	GeneratedAt string `json:"generatedAt,omitempty"`
}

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
