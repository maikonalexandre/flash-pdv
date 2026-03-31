package dto

type CreateTableInput struct {
	Number uint `json:"number" validate:"required,min=1"`
}

type TableOutput struct {
	Base
	ID     string `json:"id"`
	Number uint   `json:"number"`
}
