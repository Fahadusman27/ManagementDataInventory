package token

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"
)

// Claims merepresentasikan data klaim token autentikasi JWT
type Claims struct {
	NomorID    string `json:"nomorID"`
	Nama       string `json:"nama"`
	Departemen string `json:"departemen"`
	ExpiresAt  int64  `json:"exp"`
	JTI        string `json:"jti,omitempty"`
}

func generateJTI() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

// GenerateToken membuat token berformat JWT berbasis HMAC-SHA256
func GenerateToken(secret string, claims Claims) (string, error) {
	if claims.JTI == "" {
		jti, err := generateJTI()
		if err != nil {
			return "", err
		}
		claims.JTI = jti
	}

	header := map[string]string{
		"alg": "HS256",
		"typ": "JWT",
	}

	headerJSON, err := json.Marshal(header)
	if err != nil {
		return "", err
	}

	claimsJSON, err := json.Marshal(claims)
	if err != nil {
		return "", err
	}

	headerEnc := base64.RawURLEncoding.EncodeToString(headerJSON)
	claimsEnc := base64.RawURLEncoding.EncodeToString(claimsJSON)
	unsignedToken := fmt.Sprintf("%s.%s", headerEnc, claimsEnc)

	h := hmac.New(sha256.New, []byte(secret))
	h.Write([]byte(unsignedToken))
	signature := base64.RawURLEncoding.EncodeToString(h.Sum(nil))

	return fmt.Sprintf("%s.%s", unsignedToken, signature), nil
}

// ValidateToken memverifikasi header (alg/typ), signature HMAC-SHA256, dan masa berlaku token
func ValidateToken(secret, tokenStr string) (*Claims, error) {
	parts := strings.Split(tokenStr, ".")
	if len(parts) != 3 {
		return nil, errors.New("format token tidak valid")
	}

	unsignedToken := fmt.Sprintf("%s.%s", parts[0], parts[1])
	h := hmac.New(sha256.New, []byte(secret))
	h.Write([]byte(unsignedToken))
	expectedSig := base64.RawURLEncoding.EncodeToString(h.Sum(nil))

	if !hmac.Equal([]byte(parts[2]), []byte(expectedSig)) {
		return nil, errors.New("tanda tangan (signature) token tidak valid")
	}

	headerBytes, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return nil, fmt.Errorf("gagal decode header token: %w", err)
	}
	var header struct {
		Alg string `json:"alg"`
		Typ string `json:"typ"`
	}
	if err := json.Unmarshal(headerBytes, &header); err != nil {
		return nil, fmt.Errorf("gagal unmarshal header token: %w", err)
	}
	if header.Alg != "HS256" || header.Typ != "JWT" {
		return nil, errors.New("algoritma atau tipe header token tidak valid")
	}

	claimsBytes, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return nil, fmt.Errorf("gagal decode payload token: %w", err)
	}

	var claims Claims
	if err := json.Unmarshal(claimsBytes, &claims); err != nil {
		return nil, fmt.Errorf("gagal unmarshal klaim token: %w", err)
	}

	if claims.ExpiresAt <= 0 || time.Now().Unix() > claims.ExpiresAt {
		return nil, errors.New("token tidak memiliki exp atau telah kadaluwarsa (expired)")
	}

	return &claims, nil
}
