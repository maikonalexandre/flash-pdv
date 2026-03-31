package model

type Option struct {
	Base
	Name  string `gorm:"type:text;size(100)"`
	Price uint

	ModifiersGroupID *string         `gorm:"not null"`
	ModifiersGroup   *ModifiersGroup `gorm:"foreignKey:ModifiersGroupID"`
}
