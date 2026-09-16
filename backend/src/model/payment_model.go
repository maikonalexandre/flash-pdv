package model

import (
	"errors"

	"github.com/google/uuid"
)

type Payment struct {
	Base
	OrderID *uuid.UUID `gorm:"not null"`
	Order   Order      `gorm:"constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`

	Method string `gorm:"type:text;not null;check:method IN ('DINHEIRO','CARTAO_CREDITO','CARTAO_DEBITO','PIX')"`
	Amount uint   `gorm:"not null"`

	AmountReceived *uint
	ChangeAmount   *uint
}

var (
	ErrOrderAlreadyClosed         = errors.New("order is already closed")
	ErrOrderClosed                = errors.New("order is closed and can no longer be modified")
	ErrPaymentAmountMismatch      = errors.New("payments total does not match order total")
	ErrInsufficientAmountReceived = errors.New("amount received is less than the payment amount")
)
