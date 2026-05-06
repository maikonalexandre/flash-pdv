package decorator

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"flash-pdv/src/service"
)

type productTransactionDecorator struct {
	next service.ProductService
	uow  repository.UnitOfWork
}

func NewProductTransactionDecorator(next service.ProductService, uow repository.UnitOfWork) service.ProductService {
	return &productTransactionDecorator{
		next: next,
		uow:  uow,
	}
}

func (d *productTransactionDecorator) Create(input dto.CreateProductInput) error {
	return d.uow.Do(func(txUow repository.UnitOfWork) error {
		transactionalService := service.NewProductService(txUow.ProductRepository(), txUow.ModifiersGroupRepository(), txUow.OptionRepository(), txUow.CategoryRepository())
		return transactionalService.Create(input)
	})
}

func (d *productTransactionDecorator) Delete(id string) error {
	return d.next.Delete(id)
}

func (d *productTransactionDecorator) List(filters model.ProductFilters) ([]dto.ProductOutput, error) {
	return d.next.List(filters)
}
