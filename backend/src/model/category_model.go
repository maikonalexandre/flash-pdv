package model

import "errors"

type Category struct {
	Base
	Name        string `gorm:"type:text;uniqueIndex;not null"`
	Description string `gorm:"type:text"`

	Products []Product `gorm:"many2many:product_categories;"`
}

var (
	ErrCategoryNotFound      = errors.New("category not found")
	ErrCategoryAlreadyExists = errors.New("category already exists")
)
