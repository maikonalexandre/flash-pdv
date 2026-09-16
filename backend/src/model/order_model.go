package model

import (
	"errors"
	"time"

	"github.com/google/uuid"
)

type Order struct {
	Base
	Number        uint `gorm:"autoIncrement;uniqueIndex"`
	TableNumber   *uint
	CommandNumber *uint

	OperatorID *uuid.UUID `gorm:"not null"`
	Operator   Operator   `gorm:"constraint:OnUpdate:CASCADE,OnDelete:RESTRICT;"`

	Status   string `gorm:"type:text;default:'ABERTO';check:status IN ('ABERTO','CONFIRMADO','EM_PREPARO','PRONTO','SAIU_ENTREGA','FINALIZADO','CANCELADO')"`
	Origin   string `gorm:"type:text;default:'INTERNO';check:origin IN ('INTERNO')"`
	Type     string `gorm:"type:text;not null;check:type IN ('DELIVERY','MESA','BALCAO','COMANDA')"`
	Priority string `gorm:"type:text;default:'NORMAL';check:priority IN ('NORMAL','URGENTE')"`

	ClientCPF   string `gorm:"size:11"`
	ClientName  string
	ClientPhone string `gorm:"size:11"`

	DeliveryAddressStreet     string
	DeliveryAddressNumber     string
	DeliveryAddressDistrict   string
	DeliveryAddressCity       string
	DeliveryAddressState      string
	DeliveryAddressPostalCode string `gorm:"size:8"`
	DeliveryAddressReference  string

	CancelledAt     *time.Time
	CancelledReason string
	ExternalId      string

	TotalPrice  uint
	Subtotal    uint
	Discount    uint
	DeliveryTax uint
	ServiceTax  uint

	// Products json.RawMessage `gorm:"type:jsonb"`
	Items    []OrderItem `gorm:"foreignKey:OrderID"`
	Payments []Payment   `gorm:"foreignKey:OrderID"`
}

var (
	ErrOrderNotFound     = errors.New("order not found")
	ErrOrderItemNotFound = errors.New("order item not found")
	ErrOrderWrongType    = errors.New("order is not of the expected type")
)

type OrderFilters struct {
	TableNumber   uint
	CommandNumber uint
	Statuses      []string
	Type          string
}
