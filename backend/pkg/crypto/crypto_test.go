package crypto_test

import (
	"strings"
	"testing"

	"backend/pkg/crypto"
)

func TestCookieAndResponseAESGCM(t *testing.T) {
	key, err := crypto.DeriveAESKey("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "test")
	if err != nil {
		t.Fatalf("DeriveAESKey failed: %v", err)
	}
	if len(key) != 32 {
		t.Fatalf("Expected 32-byte key, got %d", len(key))
	}

	nonce, cipherB64, err := crypto.EncryptAESGCM(key, []byte(`{"status":"success","message":"ok"}`))
	if err != nil {
		t.Fatalf("EncryptAESGCM failed: %v", err)
	}
	plain, err := crypto.DecryptAESGCM(key, nonce, cipherB64)
	if err != nil {
		t.Fatalf("DecryptAESGCM failed: %v", err)
	}
	if string(plain) != `{"status":"success","message":"ok"}` {
		t.Fatalf("Unexpected plaintext: %s", string(plain))
	}

	type sample struct {
		Token string `json:"token"`
		Nama  string `json:"nama"`
	}
	enc, err := crypto.EncryptCookieValue(key, sample{Token: "tok-abc", Nama: "Budi"})
	if err != nil {
		t.Fatalf("EncryptCookieValue failed: %v", err)
	}
	if strings.Contains(enc, "tok-abc") || strings.Contains(enc, "Budi") {
		t.Fatalf("Cookie value leaked plaintext")
	}
	var out sample
	if err := crypto.DecryptCookieValue(key, enc, &out); err != nil {
		t.Fatalf("DecryptCookieValue failed: %v", err)
	}
	if out.Token != "tok-abc" || out.Nama != "Budi" {
		t.Fatalf("Unexpected decrypted cookie: %+v", out)
	}
}
