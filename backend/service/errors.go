package service

import (
	"errors"
)

var (
	ErrValidation          = errors.New("validasi input gagal")
	ErrInvalidCredentials  = errors.New("kredensial tidak valid")
	ErrForbiddenDepartment = errors.New("akses departemen ditolak")
	ErrInternal            = errors.New("kesalahan internal server")
)

// DomainError membungkus sentinel error domain dengan pesan user-friendly untuk diterjemahkan di layer handler.
type DomainError struct {
	Kind    error
	Message string
	Cause   error
}

func (e *DomainError) Error() string {
	if e.Message != "" {
		return e.Message
	}
	if e.Cause != nil {
		return e.Cause.Error()
	}
	return e.Kind.Error()
}

func (e *DomainError) Unwrap() error {
	return e.Kind
}

func NewDomainError(kind error, msg string, cause error) error {
	return &DomainError{
		Kind:    kind,
		Message: msg,
		Cause:   cause,
	}
}

func classifyWarehouseStatus(utilPct float64) string {
	if utilPct >= 100 {
		return "Overcapacity"
	}
	if utilPct >= 90 {
		return "Warning"
	}
	return "Normal"
}
