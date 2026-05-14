package dto

import "github.com/google/uuid"

type Options struct {
	Name  string `json:"name" validate:"required"`
	Price uint   `json:"price" validate:"required"`
}

type OptionsOutput struct {
	ID    uuid.UUID `json:"id"`
	Name  string    `json:"name" validate:"required"`
	Price uint      `json:"price" validate:"required"`
}

type CreateModifiersGroupInput struct {
	Name          string     `json:"name" validate:"required"`
	Type          string     `json:"type" validate:"required"`
	MinSelections uint       `json:"min_selections"`
	MaxSelections uint       `json:"max_selections"`
	Options       []*Options `json:"options" validate:"required,dive"`
}

type ModifiersGroupOutput struct {
	ID            uuid.UUID        `json:"id"`
	Name          string           `json:"name"`
	Type          string           `json:"type"`
	MinSelections uint             `json:"min_selections"`
	MaxSelections uint             `json:"max_selections"`
	Options       []*OptionsOutput `json:"options"`
}
