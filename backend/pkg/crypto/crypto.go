package crypto

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"strings"
)

// DeriveAESKey menormalkan string key menjadi 32 byte untuk AES-256-GCM.
func DeriveAESKey(raw, domain string) ([]byte, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return nil, errors.New("encryption key kosong")
	}
	if len(trimmed) == 64 {
		if decoded, err := hex.DecodeString(trimmed); err == nil && len(decoded) == 32 {
			return decoded, nil
		}
	}
	sum := sha256.Sum256([]byte(domain + ":" + trimmed))
	key := make([]byte, 32)
	copy(key, sum[:])
	return key, nil
}

// DeriveCookieKey menormalisasi kunci enkripsi 32-byte khusus untuk HttpOnly session cookie.
func DeriveCookieKey(cookieSecret, jwtSecret string) ([]byte, error) {
	if raw := strings.TrimSpace(cookieSecret); raw != "" {
		return DeriveAESKey(raw, "app-cookie-v1")
	}
	if strings.TrimSpace(jwtSecret) == "" {
		return nil, errors.New("cookie secret dan JWT secret kosong")
	}
	return DeriveAESKey(jwtSecret, "app-cookie-derived-v1")
}

// DeriveResponseKey menormalisasi kunci 32-byte untuk enkripsi JSON response (nil bila tidak dikonfigurasi).
func DeriveResponseKey(raw string) ([]byte, error) {
	if strings.TrimSpace(raw) == "" {
		return nil, nil
	}
	return DeriveAESKey(raw, "app-response-v1")
}

// EncryptAESGCM mengenkripsi plaintext dengan AES-256-GCM dan nonce acak 12 byte.
func EncryptAESGCM(key, plaintext []byte) (nonceB64 string, cipherB64 string, err error) {
	if len(key) != 32 {
		return "", "", errors.New("kunci AES-256 harus 32 byte")
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return "", "", err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", "", err
	}
	nonce := make([]byte, gcm.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return "", "", err
	}
	ciphertext := gcm.Seal(nil, nonce, plaintext, nil)
	return base64.StdEncoding.EncodeToString(nonce), base64.StdEncoding.EncodeToString(ciphertext), nil
}

// DecryptAESGCM mendekripsi payload AES-256-GCM dari nonce & ciphertext base64.
func DecryptAESGCM(key []byte, nonceB64, cipherB64 string) ([]byte, error) {
	if len(key) != 32 {
		return nil, errors.New("kunci AES-256 harus 32 byte")
	}
	nonce, err := base64.StdEncoding.DecodeString(nonceB64)
	if err != nil {
		return nil, err
	}
	ciphertext, err := base64.StdEncoding.DecodeString(cipherB64)
	if err != nil {
		return nil, err
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	if len(nonce) != gcm.NonceSize() {
		return nil, errors.New("ukuran nonce tidak valid")
	}
	return gcm.Open(nil, nonce, ciphertext, nil)
}

// EncryptCookieValue men-serialize payload JSON dan mengenkripsinya ke string base64url aman untuk cookie.
func EncryptCookieValue(key []byte, payload any) (string, error) {
	if len(key) != 32 {
		return "", errors.New("kunci cookie AES-256 harus 32 byte")
	}
	plaintext, err := json.Marshal(payload)
	if err != nil {
		return "", err
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return "", err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}
	nonce := make([]byte, gcm.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return "", err
	}
	sealed := gcm.Seal(nonce, nonce, plaintext, nil)
	return base64.RawURLEncoding.EncodeToString(sealed), nil
}

// DecryptCookieValue mendekripsi string cookie base64url AES-256-GCM ke struct tujuan.
func DecryptCookieValue(key []byte, encoded string, dst any) error {
	if len(key) != 32 {
		return errors.New("kunci cookie AES-256 harus 32 byte")
	}
	raw, err := base64.RawURLEncoding.DecodeString(strings.TrimSpace(encoded))
	if err != nil {
		return err
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return err
	}
	nonceSize := gcm.NonceSize()
	if len(raw) <= nonceSize {
		return errors.New("nilai cookie terenkripsi tidak valid")
	}
	plaintext, err := gcm.Open(nil, raw[:nonceSize], raw[nonceSize:], nil)
	if err != nil {
		return err
	}
	return json.Unmarshal(plaintext, dst)
}
