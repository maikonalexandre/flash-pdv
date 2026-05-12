package model

import "github.com/google/uuid"

type OrderItemOption struct {
	Base
	Name  string `gorm:"type:text;size(100)"`
	Price uint

	OptionID *uuid.UUID `gorm:"constraint:OnUpdate:CASCADE,OnDelete:SET NULL;"`
	Option   *Option

	OrderItemID uuid.UUID
	OrderItem   OrderItem `gorm:"constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
}
