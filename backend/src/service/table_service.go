package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
)

type TableService interface {
	Create(input dto.CreateTableInput) error
	Delete(id string) error
	FindAll() ([]dto.TableOutput, error)
}

type tableService struct {
	repo repository.TableRepository
}

func NewTableService(repo repository.TableRepository) TableService {
	return &tableService{repo: repo}
}

func (s *tableService) Create(input dto.CreateTableInput) error {
	table := &model.Table{
		Number: input.Number,
	}

	return s.repo.Create(table)
}

func (s *tableService) FindAll() ([]dto.TableOutput, error) {
	tables, err := s.repo.FindAll()

	if err != nil {
		return nil, err
	}

	output := make([]dto.TableOutput, len(tables))
	for i, t := range tables {
		output[i] = dto.TableOutput{
			Base: dto.Base{
				ID:        t.ID,
				CreatedAt: t.CreatedAt,
				UpdatedAt: t.UpdatedAt,
			},
			ID:     t.ID,
			Number: t.Number,
		}
	}

	return output, nil
}

func (s *tableService) Delete(id string) error {
	return s.repo.Delete(id)
}
