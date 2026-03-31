package service

import (
	"errors"
	"flash-pdv/src/dto"
	"flash-pdv/src/repository"
	"flash-pdv/src/utils"
)

type AuthService interface {
	Login(input dto.LoginInput) (string, error)
}

type authService struct {
	repo repository.OperatorRepository
}

func NewAuthService(repo repository.OperatorRepository) AuthService {
	return &authService{repo: repo}
}

func (s *authService) Login(input dto.LoginInput) (string, error) {
	operator, err := s.repo.FindByLogin(input.Login)
	if err != nil {
		return "", errors.New("invalid credentials")
	}

	if !utils.CheckPin(input.Pin, operator.Pin) {
		return "", errors.New("invalid credentials")
	}

	return utils.GenerateToken(operator.ID, operator.Role)
}
