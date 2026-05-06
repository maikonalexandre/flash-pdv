package model

import "errors"

type Product struct {
	Base
	Number      uint   `gorm:"autoIncrement;uniqueIndex"`
	Name        string `gorm:"type:text;size(100)"`
	Description string
	Price       uint
	// Category    *string `gorm:"type:text;check:category IN ('BEBIDAS', 'ALIMENTOS', 'OUTROS')"`
	Categories      []Category       `gorm:"many2many:product_categories;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
	ModifiersGroups []ModifiersGroup `gorm:"foreignKey:ProductID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
}

var ErrProductNotFound = errors.New("product not found")

type ProductFilters struct {
	Name       string
	CategoryID string
}
