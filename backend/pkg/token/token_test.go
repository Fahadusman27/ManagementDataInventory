package token_test

import (
	"encoding/base64"
	"encoding/json"
	"strings"
	"testing"
	"time"

	"backend/pkg/token"
)

func TestValidateToken_SecurityChecks(t *testing.T) {
	secret := "test-secret-key-at-least-32-chars!"

	tok, err := token.GenerateToken(secret, token.Claims{
		NomorID:    "123",
		Nama:       "Budi",
		Departemen: "PPIC",
		ExpiresAt:  time.Now().Add(1 * time.Hour).Unix(),
	})
	if err != nil {
		t.Fatalf("GenerateToken failed: %v", err)
	}
	claims, err := token.ValidateToken(secret, tok)
	if err != nil {
		t.Fatalf("ValidateToken failed on valid token: %v", err)
	}
	if claims.JTI == "" {
		t.Fatalf("Expected generated token to have non-empty JTI")
	}

	// Token with exp = 0 must be rejected
	noExpTok, err := token.GenerateToken(secret, token.Claims{
		NomorID:    "123",
		Nama:       "Budi",
		Departemen: "PPIC",
		ExpiresAt:  0,
	})
	if err != nil {
		t.Fatalf("GenerateToken failed: %v", err)
	}
	if _, err := token.ValidateToken(secret, noExpTok); err == nil {
		t.Fatalf("Expected token with exp=0 to be rejected")
	}

	// Token with manipulated header alg ("none") must be rejected
	parts := strings.Split(tok, ".")
	badHeader, _ := json.Marshal(map[string]string{"alg": "none", "typ": "JWT"})
	parts[0] = base64.RawURLEncoding.EncodeToString(badHeader)
	if _, err := token.ValidateToken(secret, strings.Join(parts, ".")); err == nil {
		t.Fatalf("Expected token with modified header to fail validation")
	}
}
