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
	Position      uint

	ProductID *uuid.UUID `gorm:"not null"`
	Product   *Product   `gorm:"foreignKey:ProductID"`

	Options []ModifiersGroupOption `gorm:"foreignKey:ModifiersGroupID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
}

// ModifiersGroupOption liga uma opção do cadastro a um grupo, na ordem em que aparece.
type ModifiersGroupOption struct {
	ModifiersGroupID uuid.UUID `gorm:"type:uuid;primaryKey"`
	OptionID         uuid.UUID `gorm:"type:uuid;primaryKey"`
	Position         uint

	Option *Option `gorm:"foreignKey:OptionID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT;"`
}

var (
	ErrOptionNotInProduct        = errors.New("option does not belong to the product")
	ErrInvalidModifiersSelection = errors.New("number of selected options is out of the modifiers group limits")
	ErrModifiersGroupNotFound    = errors.New("modifiers group not found")
	ErrOptionRepeatedInProduct   = errors.New("an option can appear in only one group of the product")
)
