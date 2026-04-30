package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
)

type CategoryService interface {
	Create(input dto.CreateCategoryInput) error
	Delete(id string) error
	FindAll() ([]dto.CategoryOutput, error)
}

type categoryService struct {
	repo repository.CategoryRepository
}

func NewCategoryService(repo repository.CategoryRepository) CategoryService {
	return &categoryService{repo: repo}
}

func (s *categoryService) Create(input dto.CreateCategoryInput) error {
	category := &model.Category{
		Name:        input.Name,
		Description: input.Description,
	}

	return s.repo.Create(category)
}

func (s *categoryService) FindAll() ([]dto.CategoryOutput, error) {
	categories, err := s.repo.FindAll()

	if err != nil {
		return nil, err
	}

	output := make([]dto.CategoryOutput, len(categories))
	for i, t := range categories {
		output[i] = dto.CategoryOutput{
			Base: dto.Base{
				ID:        t.ID,
				CreatedAt: t.CreatedAt,
				UpdatedAt: t.UpdatedAt,
			},
			Name:        t.Name,
			Description: t.Description,
		}
	}

	return output, nil
}

func (s *categoryService) Delete(id string) error {
	return s.repo.Delete(id)
}
