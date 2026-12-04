package dto

type CreateOptionCategoryInput struct {
	Name        string `json:"name" validate:"required"`
	Description string `json:"description"`
}

type OptionCategoryOutput struct {
	Base
	Name        string `json:"name"`
	Description string `json:"description"`
}
