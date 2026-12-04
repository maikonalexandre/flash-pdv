package model

import "errors"

// OptionCategory agrupa opções no cadastro (Bordas, Adicionais, Molhos).
// É separada de Category para não aparecer como filtro de produtos nas telas de venda.
type OptionCategory struct {
	Base
	Name        string `gorm:"type:text;uniqueIndex;not null"`
	Description string `gorm:"type:text"`

	Options []Option `gorm:"foreignKey:OptionCategoryID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT;"`
}

var (
	ErrOptionCategoryNotFound      = errors.New("option category not found")
	ErrOptionCategoryAlreadyExists = errors.New("option category already exists")
	ErrOptionCategoryInUse         = errors.New("option category has options")
)
