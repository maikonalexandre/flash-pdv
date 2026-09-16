package dto

type CreateTableInput struct {
	Number uint `json:"number" validate:"required,min=1"`
}

type CreateTablesBatchInput struct {
	Numbers []uint `json:"numbers" validate:"required,min=1,dive,min=1"`
}

type TableOutput struct {
	Base
	Number uint `json:"number"`
}
