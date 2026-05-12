package model

import (
	"github.com/google/uuid"
)

type OrderItem struct {
	Base
	OrderID *uuid.UUID `gorm:"not null"`
	Order   Order      `gorm:"constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`

	Name        string `gorm:"type:text;size(100)"`
	Description string

	ProductID *uuid.UUID
	Product   *Product `gorm:"constraint:OnUpdate:CASCADE,OnDelete:SET NULL;"`

	Amount     uint
	UnitPrice  uint
	TotalPrice uint

	Notes   string
	Options []OrderItemOption `gorm:"foreignKey:OrderItemID"`
}
