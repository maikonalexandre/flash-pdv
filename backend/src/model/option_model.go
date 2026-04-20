package model

import "github.com/google/uuid"

type Option struct {
	Base
	Name  string `gorm:"type:text;size(100)"`
	Price uint

	ModifiersGroupID *uuid.UUID      `gorm:"not null"`
	ModifiersGroup   *ModifiersGroup `gorm:"foreignKey:ModifiersGroupID"`
}
