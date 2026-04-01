package dto

type CreateProductInput struct {
	Name        string `json:"name" validate:"required"`
	Description string `json:"description" validate:"required"`
	Price       uint   `json:"price" validate:"required"`
	Category    string `json:"category" validate:"required,oneof=BEBIDAS ALIMENTOS OUTROS"`

	Modifiers []*CreateModifiersGroupInput `json:"modifiers" validate:"dive"`
}
