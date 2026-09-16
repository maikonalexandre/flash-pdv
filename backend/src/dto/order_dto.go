package dto

import (
	"time"

	"github.com/google/uuid"
)

type OrderModifiersOptions struct {
	ID    *uuid.UUID `json:"id"`
	Price uint       `json:"price" validate:"required"`
	Name  string     `json:"name" validate:"required"`
}

type OrderProductInput struct {
	ID   *uuid.UUID `json:"id"`
	Name string     `json:"name" validate:"required"`

	Price       uint   `json:"price" validate:"required"`
	Amount      uint   `json:"amount" validate:"required,min=1"`
	Description string `json:"description"`
	Notes       string `json:"notes"`

	Options []*OrderModifiersOptions `json:"options" validate:"dive"`
}

type CreateOrderInput struct {
	Type     string `json:"type" validate:"required,oneof=DELIVERY MESA BALCAO COMANDA"`
	Priority string `json:"priority" validate:"omitempty,oneof=NORMAL URGENTE"`

	ClientCPF   string `json:"client_cpf" validate:"omitempty,len=11"`
	ClientName  string `json:"client_name" validate:"omitempty,max=100"`
	ClientPhone string `json:"client_phone" validate:"omitempty,len=11"`

	TableNumber   *uint `json:"table_number" validate:"required_if=Type MESA"`
	CommandNumber *uint `json:"command_number" validate:"required_if=Type COMANDA"`

	// Delivery (usar quando Type = DELIVERY)
	DeliveryAddressStreet     string `json:"delivery_address_street" validate:"max=255,required_if=Type DELIVERY"`
	DeliveryAddressNumber     string `json:"delivery_address_number" validate:"max=20,required_if=Type DELIVERY"`
	DeliveryAddressDistrict   string `json:"delivery_address_district" validate:"max=100,required_if=Type DELIVERY"`
	DeliveryAddressCity       string `json:"delivery_address_city" validate:"omitempty,max=100"`
	DeliveryAddressState      string `json:"delivery_address_state" validate:"omitempty,len=2"`
	DeliveryAddressPostalCode string `json:"delivery_address_postal_code" validate:"omitempty,len=8"`
	DeliveryAddressReference  string `json:"delivery_address_reference" validate:"omitempty,max=255"`

	ExternalId string               `json:"external_id" validate:"omitempty,max=100"`
	Products   []*OrderProductInput `json:"products" validate:"dive"`

	Discount    uint `json:"discount"`
	DeliveryTax uint `json:"delivery_tax"`
	ServiceTax  uint `json:"service_tax"`
}

type OrderItemOptionOutput struct {
	ID uuid.UUID `json:"id"`

	Name  string `json:"name"`
	Price uint   `json:"price"`
}

type OrderItemOutput struct {
	ID uuid.UUID `json:"id"`

	Name string `json:"name"`

	Amount     uint `json:"amount"`
	UnitPrice  uint `json:"unit_price"`
	TotalPrice uint `json:"total_price"`

	Notes string `json:"notes"`

	Options []OrderItemOptionOutput `json:"options,omitempty"`
}

type OrderOutput struct {
	ID     uuid.UUID `json:"id"`
	Number uint      `json:"number"`

	Status   string `json:"status"`
	Origin   string `json:"origin"`
	Type     string `json:"type"`
	Priority string `json:"priority"`

	OperatorID string         `json:"operator_id"`
	Operator   OperatorOutput `json:"operator"`

	ClientCPF   string `json:"client_cpf,omitempty"`
	ClientName  string `json:"client_name,omitempty"`
	ClientPhone string `json:"client_phone,omitempty"`

	TableNumber   uint `json:"table_number,omitempty"`
	CommandNumber uint `json:"command_number,omitempty"`

	// Delivery
	DeliveryAddressStreet     string `json:"delivery_address_street,omitempty"`
	DeliveryAddressNumber     string `json:"delivery_address_number,omitempty"`
	DeliveryAddressDistrict   string `json:"delivery_address_district,omitempty"`
	DeliveryAddressCity       string `json:"delivery_address_city,omitempty"`
	DeliveryAddressState      string `json:"delivery_address_state,omitempty"`
	DeliveryAddressPostalCode string `json:"delivery_address_postal_code,omitempty"`
	DeliveryAddressReference  string `json:"delivery_address_reference,omitempty"`

	ExternalId string `json:"external_id,omitempty"`

	CancelledAt     *time.Time `json:"cancelled_at,omitempty"`
	CancelledReason string     `json:"cancelled_reason,omitempty"`

	// Financeiro
	Subtotal    uint `json:"subtotal"`
	Discount    uint `json:"discount"`
	DeliveryTax uint `json:"delivery_tax"`
	ServiceTax  uint `json:"service_tax"`
	TotalPrice  uint `json:"total_price"`

	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	Items    []OrderItemOutput `json:"items,omitempty"`
	Payments []PaymentOutput   `json:"payments,omitempty"`
}

type AddOrderProduct struct {
	Products []*OrderProductInput `json:"products" validate:"required,dive"`
}

type ClosePaymentInput struct {
	Method         string `json:"method" validate:"required,oneof=DINHEIRO CARTAO_CREDITO CARTAO_DEBITO PIX"`
	Amount         uint   `json:"amount" validate:"required,min=1"`
	AmountReceived *uint  `json:"amount_received" validate:"required_if=Method DINHEIRO"`
}

type CloseOrderInput struct {
	Payments []ClosePaymentInput `json:"payments" validate:"required,min=1,dive"`
}

type PaymentOutput struct {
	ID uuid.UUID `json:"id"`

	Method         string `json:"method"`
	Amount         uint   `json:"amount"`
	AmountReceived *uint  `json:"amount_received,omitempty"`
	ChangeAmount   *uint  `json:"change_amount,omitempty"`
}

type UpdateOrderDeliveryInfoInput struct {
	ClientName  string `json:"client_name" validate:"required,max=100"`
	ClientPhone string `json:"client_phone" validate:"required,len=11"`
	ClientCPF   string `json:"client_cpf" validate:"omitempty,len=11"`

	DeliveryAddressStreet     string `json:"delivery_address_street" validate:"required,max=255"`
	DeliveryAddressNumber     string `json:"delivery_address_number" validate:"required,max=20"`
	DeliveryAddressDistrict   string `json:"delivery_address_district" validate:"required,max=100"`
	DeliveryAddressCity       string `json:"delivery_address_city" validate:"omitempty,max=100"`
	DeliveryAddressState      string `json:"delivery_address_state" validate:"omitempty,len=2"`
	DeliveryAddressPostalCode string `json:"delivery_address_postal_code" validate:"omitempty,len=8"`
	DeliveryAddressReference  string `json:"delivery_address_reference" validate:"omitempty,max=255"`
}
