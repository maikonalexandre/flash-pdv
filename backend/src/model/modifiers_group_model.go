package model

import (
	"errors"

	"github.com/google/uuid"
)

type ModifiersGroup struct {
	Base
	Name          string `gorm:"type:text;size(100)"`
	Type          string `gorm:"type:text;default:'UNICO';check:type IN ('UNICO','MULTIPLO')"`
	MinSelections uint
	MaxSelections uint

	ProductID *uuid.UUID `gorm:"not null"`
	Product   *Product   `gorm:"foreignKey:ProductID"`

	Options []Option `gorm:"foreignKey:ModifiersGroupID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
}

var (
	ErrOptionNotInProduct        = errors.New("option does not belong to the product")
	ErrInvalidModifiersSelection = errors.New("number of selected options is out of the modifiers group limits")
)
