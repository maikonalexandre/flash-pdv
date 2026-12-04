package dto

import "github.com/google/uuid"

type OptionsOutput struct {
	ID    uuid.UUID `json:"id"`
	Name  string    `json:"name"`
	Price uint      `json:"price"`
}

type CreateModifiersGroupInput struct {
	Name          string `json:"name" validate:"required"`
	Type          string `json:"type" validate:"required"`
	MinSelections uint   `json:"min_selections"`
	MaxSelections uint   `json:"max_selections"`
	// Opções do cadastro, na ordem em que devem aparecer.
	OptionIDs []uuid.UUID `json:"option_ids" validate:"required,min=1"`
}

type ModifiersGroupOutput struct {
	ID            uuid.UUID        `json:"id"`
	Name          string           `json:"name"`
	Type          string           `json:"type"`
	MinSelections uint             `json:"min_selections"`
	MaxSelections uint             `json:"max_selections"`
	Options       []*OptionsOutput `json:"options"`
}
