package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
)

type OptionCategoryService interface {
	Create(input dto.CreateOptionCategoryInput) error
	Delete(id string) error
	FindAll() ([]dto.OptionCategoryOutput, error)
}

type optionCategoryService struct {
	repo repository.OptionCategoryRepository
}

func NewOptionCategoryService(repo repository.OptionCategoryRepository) OptionCategoryService {
	return &optionCategoryService{repo: repo}
}

func (s *optionCategoryService) Create(input dto.CreateOptionCategoryInput) error {
	return s.repo.Create(&model.OptionCategory{
		Name:        input.Name,
		Description: input.Description,
	})
}

func (s *optionCategoryService) Delete(id string) error {
	return s.repo.Delete(id)
}

func (s *optionCategoryService) FindAll() ([]dto.OptionCategoryOutput, error) {
	categories, err := s.repo.FindAll()
	if err != nil {
		return nil, err
	}

	output := make([]dto.OptionCategoryOutput, len(categories))
	for i, c := range categories {
		output[i] = dto.OptionCategoryOutput{
			Base: dto.Base{
				ID:        c.ID,
				CreatedAt: c.CreatedAt,
				UpdatedAt: c.UpdatedAt,
			},
			Name:        c.Name,
			Description: c.Description,
		}
	}

	return output, nil
}
