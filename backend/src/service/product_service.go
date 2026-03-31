package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
)

type ProductService interface {
	Create(input dto.CreateProductInput) error
	Delete(id string) error
}

type productService struct {
	repo               repository.ProductRepository
	modifiersGroupRepo repository.ModifiersGroupRepository
	optionRepo         repository.OptionRepository
}

func NewProductService(repo repository.ProductRepository, modifiersGroupRepo repository.ModifiersGroupRepository, optionRepo repository.OptionRepository) ProductService {
	return &productService{repo: repo, modifiersGroupRepo: modifiersGroupRepo, optionRepo: optionRepo}
}

func (s *productService) Create(input dto.CreateProductInput) error {
	product := &model.Product{
		Name:        input.Name,
		Description: input.Description,
		Price:       input.Price,
	}

	err := s.repo.Create(product)
	if err != nil {
		return err
	}

	if input.Modifiers != nil {
		for _, m := range input.Modifiers {
			modifierGroup := &model.ModifiersGroup{
				Name:          m.Name,
				Type:          m.Type,
				MinSelections: m.MinSelections,
				MaxSelections: m.MaxSelections,
				ProductID:     &product.ID,
			}

			err := s.modifiersGroupRepo.Create(modifierGroup)
			if err != nil {
				return err
			}

			for _, op := range m.Options {
				option := &model.Option{
					Name:             op.Name,
					Price:            op.Price,
					ModifiersGroupID: &modifierGroup.ID,
				}

				err := s.optionRepo.Create(option)
				if err != nil {
					return err
				}
			}

		}
	}

	return nil
}

func (s *productService) Delete(id string) error {
	return s.repo.Delete(id)
}
