package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"

	"github.com/google/uuid"
)

type OptionService interface {
	Create(input dto.CreateOptionInput) (*dto.OptionOutput, error)
	Update(id uuid.UUID, input dto.UpdateOptionInput) error
	Delete(id uuid.UUID) error
	List(filters model.OptionFilters) ([]dto.OptionOutput, error)
}

type optionService struct {
	repo         repository.OptionRepository
	categoryRepo repository.OptionCategoryRepository
}

func NewOptionService(repo repository.OptionRepository, categoryRepo repository.OptionCategoryRepository) OptionService {
	return &optionService{repo: repo, categoryRepo: categoryRepo}
}

func (s *optionService) Create(input dto.CreateOptionInput) (*dto.OptionOutput, error) {
	category, err := s.categoryRepo.FindById(input.CategoryID)
	if err != nil {
		return nil, err
	}

	option := &model.Option{
		Name:             input.Name,
		Price:            input.Price,
		OptionCategoryID: category.ID,
	}

	if err := s.repo.Create(option, input.GroupIDs); err != nil {
		return nil, err
	}

	option.OptionCategory = category

	usage, err := s.repo.FindUsage([]uuid.UUID{option.ID})
	if err != nil {
		return nil, err
	}

	output := toOptionOutput(*option, usage)
	return &output, nil
}

func (s *optionService) Update(id uuid.UUID, input dto.UpdateOptionInput) error {
	if _, err := s.categoryRepo.FindById(input.CategoryID); err != nil {
		return err
	}

	return s.repo.Update(&model.Option{
		Base:             model.Base{ID: id},
		Name:             input.Name,
		Price:            input.Price,
		OptionCategoryID: input.CategoryID,
	})
}

func (s *optionService) Delete(id uuid.UUID) error {
	return s.repo.Delete(id)
}

func (s *optionService) List(filters model.OptionFilters) ([]dto.OptionOutput, error) {
	options, err := s.repo.List(filters)
	if err != nil {
		return nil, err
	}

	ids := make([]uuid.UUID, len(options))
	for i, op := range options {
		ids[i] = op.ID
	}

	usage, err := s.repo.FindUsage(ids)
	if err != nil {
		return nil, err
	}

	output := make([]dto.OptionOutput, len(options))
	for i, op := range options {
		output[i] = toOptionOutput(op, usage)
	}

	return output, nil
}

func toOptionOutput(option model.Option, usage []model.OptionUsage) dto.OptionOutput {
	output := dto.OptionOutput{
		Base: dto.Base{
			ID:        option.ID,
			CreatedAt: option.CreatedAt,
			UpdatedAt: option.UpdatedAt,
		},
		Name:       option.Name,
		Price:      option.Price,
		CategoryID: option.OptionCategoryID,
		Usage:      []dto.OptionUsageOutput{},
	}

	if option.OptionCategory != nil {
		output.CategoryName = option.OptionCategory.Name
	}

	for _, u := range usage {
		if u.OptionID != option.ID {
			continue
		}

		output.Usage = append(output.Usage, dto.OptionUsageOutput{
			GroupID:     u.GroupID,
			GroupName:   u.GroupName,
			ProductID:   u.ProductID,
			ProductName: u.ProductName,
		})
	}

	return output
}
