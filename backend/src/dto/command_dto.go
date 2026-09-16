package dto

type CreateCommandInput struct {
	Number uint `json:"number" validate:"required,min=1"`
}

type CreateCommandsBatchInput struct {
	Numbers []uint `json:"numbers" validate:"required,min=1,dive,min=1"`
}

type CommandOutput struct {
	Base
	Number uint `json:"number"`
}
