package dto

import "github.com/google/uuid"

type CreateOptionInput struct {
	Name string `json:"name" validate:"required"`
	// Preço zero é permitido: "Mal passado" e "Sem cebola" não custam nada.
	Price      uint      `json:"price"`
	CategoryID uuid.UUID `json:"category_id" validate:"required"`
	// Grupos de produtos em que a opção nova já entra, no fim da lista.
	GroupIDs []uuid.UUID `json:"group_ids"`
}

type UpdateOptionInput struct {
	Name       string    `json:"name" validate:"required"`
	Price      uint      `json:"price"`
	CategoryID uuid.UUID `json:"category_id" validate:"required"`
}

type OptionUsageOutput struct {
	GroupID     uuid.UUID `json:"group_id"`
	GroupName   string    `json:"group_name"`
	ProductID   uuid.UUID `json:"product_id"`
	ProductName string    `json:"product_name"`
}

type OptionOutput struct {
	Base
	Name         string              `json:"name"`
	Price        uint                `json:"price"`
	CategoryID   uuid.UUID           `json:"category_id"`
	CategoryName string              `json:"category_name"`
	Usage        []OptionUsageOutput `json:"usage"`
}
