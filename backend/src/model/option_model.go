package model

import (
	"errors"

	"github.com/google/uuid"
)

// Option é cadastrada uma vez e reutilizada nos grupos de vários produtos,
// então mudar o preço aqui vale para todos eles.
type Option struct {
	Base
	Name  string `gorm:"type:text;size(100);not null;uniqueIndex:idx_option_category_name"`
	Price uint

	OptionCategoryID uuid.UUID       `gorm:"type:uuid;not null;uniqueIndex:idx_option_category_name"`
	OptionCategory   *OptionCategory `gorm:"foreignKey:OptionCategoryID"`
}

// OptionUsage é um grupo de produto em que a opção aparece.
type OptionUsage struct {
	OptionID    uuid.UUID
	GroupID     uuid.UUID
	GroupName   string
	ProductID   uuid.UUID
	ProductName string
}

type OptionFilters struct {
	Name             string
	OptionCategoryID string
}

var (
	ErrOptionNotFound      = errors.New("option not found")
	ErrOptionAlreadyExists = errors.New("option already exists in this category")
	ErrOptionInUse         = errors.New("option is used by product modifiers groups")
)
