package services

import (
	"testing"
)

// TestGenerateToken validates token generation is deterministic in length and randomness.
func TestGenerateToken(t *testing.T) {
	t1, err := generateToken()
	if err != nil {
		t.Fatal(err)
	}

	t2, err := generateToken()
	if err != nil {
		t.Fatal(err)
	}

	if t1 == t2 {
		t.Fatal("expected unique tokens")
	}

	if len(t1) != 32 {
		t.Fatalf("expected 32 chars, got %d", len(t1))
	}
}