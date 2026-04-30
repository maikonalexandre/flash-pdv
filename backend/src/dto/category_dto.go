package dto

type CreateCategoryInput struct {
	Name        string `json:"name" validate:"required"`
	Description string `json:"description"`
}

type CategoryOutput struct {
	Base
	Name        string `json:"name"`
	Description string `json:"description"`
}
