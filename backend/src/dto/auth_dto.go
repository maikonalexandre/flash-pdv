package dto

type LoginInput struct {
	Login string `json:"login" validate:"required,min=3"`
	Pin   string `json:"pin" validate:"required,len=4"`
}

type LoginOutput struct {
	Token string `json:"token"`
}
