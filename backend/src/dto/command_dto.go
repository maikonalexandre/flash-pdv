package dto

type CreateCommandInput struct {
	Number uint `json:"number" validate:"required,min=1"`
}

type CommandOutput struct {
	Base
	Number uint `json:"number"`
}
