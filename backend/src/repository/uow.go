package repository

import (
	"gorm.io/gorm"
)

type UnitOfWork interface {
	Do(fn func(uow UnitOfWork) error) error
	ProductRepository() ProductRepository
	ModifiersGroupRepository() ModifiersGroupRepository
	OptionRepository() OptionRepository
	CategoryRepository() CategoryRepository
}

type unitOfWork struct {
	db *gorm.DB
}

func NewUnitOfWork(db *gorm.DB) UnitOfWork {
	return &unitOfWork{db: db}
}

func (u *unitOfWork) Do(fn func(uow UnitOfWork) error) error {
	return u.db.Transaction(func(tx *gorm.DB) error {
		transactionalUow := &unitOfWork{db: tx}
		return fn(transactionalUow)
	})
}

func (u *unitOfWork) ProductRepository() ProductRepository {
	return NewProductRepository(u.db)
}

func (u *unitOfWork) ModifiersGroupRepository() ModifiersGroupRepository {
	return NewModifiersGroupRepository(u.db)
}

func (u *unitOfWork) OptionRepository() OptionRepository {
	return NewOptionRepository(u.db)
}

func (u *unitOfWork) CategoryRepository() CategoryRepository {
	return NewCategoryRepository(u.db)
}
