package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"flash-pdv/src/utils"
)

type OperatorService interface {
	Create(input dto.CreateOperatorInput) error
	Delete(id string) error
	FindAll() ([]dto.OperatorOutput, error)
}

type operatorService struct {
	repo repository.OperatorRepository
}

func NewOperatorService(repo repository.OperatorRepository) OperatorService {
	return &operatorService{repo: repo}
}

func (s *operatorService) Create(input dto.CreateOperatorInput) error {
	pin, err := utils.HashPin(input.Pin)

	if err != nil {
		return err
	}

	operator := &model.Operator{
		Name:  input.Name,
		Login: input.Login,
		Pin:   pin,
		Role:  input.Role,
	}

	return s.repo.Create(operator)
}

func (s *operatorService) FindAll() ([]dto.OperatorOutput, error) {
	operators, err := s.repo.FindAll()

	if err != nil {
		return nil, err
	}

	output := make([]dto.OperatorOutput, len(operators))
	for i, t := range operators {
		output[i] = dto.OperatorOutput{
			Base: dto.Base{
				ID:        t.ID,
				CreatedAt: t.CreatedAt,
				UpdatedAt: t.UpdatedAt,
			},
			Name:  t.Name,
			Login: t.Login,
			Pin:   t.Pin,
			Role:  t.Role,
		}
	}

	return output, nil
}

func (s *operatorService) Delete(id string) error {
	return s.repo.Delete(id)
}
