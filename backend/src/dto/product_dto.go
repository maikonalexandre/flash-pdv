package dto

import "github.com/google/uuid"

type CreateProductInput struct {
	Name        string      `json:"name" validate:"required"`
	Description string      `json:"description" validate:"required"`
	Price       uint        `json:"price" validate:"required"`
	CategoryIDs []uuid.UUID `json:"category_ids"`

	Modifiers []*CreateModifiersGroupInput `json:"modifiers" validate:"dive"`
}

type UpdateProductInput struct {
	Name        string      `json:"name" validate:"required"`
	Description string      `json:"description" validate:"required"`
	Price       uint        `json:"price" validate:"required"`
	CategoryIDs []uuid.UUID `json:"category_ids"`

	Modifiers []*CreateModifiersGroupInput `json:"modifiers" validate:"dive"`
}

type ProductOutput struct {
	Base
	Name        string      `json:"name"`
	Description string      `json:"description"`
	Price       uint        `json:"price"`
	CategoryIDs []uuid.UUID `json:"category_ids"`

	Modifiers []ModifiersGroupOutput `json:"modifiers"`
}
