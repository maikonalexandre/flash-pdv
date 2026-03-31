package dto

type CreateOperatorInput struct {
	Name  string `json:"name" validate:"required,min=3"`
	Login string `json:"login" validate:"required,min=3"`
	Pin   string `json:"pin" validate:"required,len=4"`
	Role  string `json:"role"`
}

type OperatorOutput struct {
	Base
	Name  string `json:"name"`
	Login string `json:"login"`
	Pin   string `json:"-"`
	Role  string `json:"role"`
}
