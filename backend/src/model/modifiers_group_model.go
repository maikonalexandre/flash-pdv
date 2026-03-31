package model

type ModifiersGroup struct {
	Base
	Name          string `gorm:"type:text;size(100)"`
	Type          string `gorm:"type:text;default:'UNICO';check:type IN ('UNICO','MULTIPLO')"`
	MinSelections uint
	MaxSelections uint

	ProductID *string  `gorm:"not null"`
	Product   *Product `gorm:"foreignKey:ProductID"`

	Options []Option `gorm:"foreignKey:ModifiersGroupID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`
}
