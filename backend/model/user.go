package model

// User entitas data akun pengguna dari database adi_persons.dbo.karyawan
type User struct {
	NomorID        string `json:"nomorID"`
	Nama           string `json:"nama"`
	KodeDepartemen string `json:"kodeDepartemen"`
	PasswordHash   string `json:"-"`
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

// LoginResponse format standar response JSON login (tanpa data dan token)
type LoginResponse struct {
	Status  string `json:"status"`
	Message string `json:"message"`
}

// AuthLoginResult hasil domain dari proses autentikasi login di layer service
type AuthLoginResult struct {
	Message string
	User    UserData
	Token   string
}

// SessionCookiePayload isi payload terenkripsi di dalam HttpOnly cookie sesi pengguna
type SessionCookiePayload struct {
	Token string   `json:"token"`
	Data  UserData `json:"data"`
}
