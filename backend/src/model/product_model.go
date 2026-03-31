package model

type Product struct {
	Base
	Name        string `gorm:"type:text;size(100)"`
	Description string
	Price       uint
	Category    *string `gorm:"type:text;check:category IN ('BEBIDAS', 'ALIMENTOS', 'OUTROS')"`

	ModifiersGroups []ModifiersGroup `gorm:"foreignKey:ProductID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
}
