package model

// User entitas data akun pengguna dari database adi_persons.dbo.Karyawan_copy1
type User struct {
	NomorID        string `json:"nomorID"`
	Nama           string `json:"nama"`
	KodeDepartemen string `json:"kodeDepartemen"`
}

// LoginRequest payload request dari form login frontend
type LoginRequest struct {
	NomorID        string `json:"nomorID"`
	Password       string `json:"password"`
	KodeDepartemen string `json:"kodeDepartemen,omitempty"`
	IsPPIC         bool   `json:"isPPIC,omitempty"`
}

// UserData data identitas pengguna yang disertakan pada response login
type UserData struct {
	NomorID        string `json:"nomorID"`
	Nama           string `json:"nama"`
	KodeDepartemen string `json:"kodeDepartemen"`
}

// LoginResponse format standar response login
type LoginResponse struct {
	Status  string    `json:"status"`
	Message string    `json:"message"`
	Data    *UserData `json:"data,omitempty"`
	Token   string    `json:"token,omitempty"`
}
