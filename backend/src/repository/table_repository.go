package repository

import (
	"errors"
	"flash-pdv/src/model"

	"gorm.io/gorm"
)

type TableRepository interface {
	Create(table *model.Table) error
	FindAll() ([]*model.Table, error)
	Delete(id string) error
}

type tableRepository struct {
	db *gorm.DB
}

func NewTableRepository(db *gorm.DB) TableRepository {
	return &tableRepository{db: db}
}

func (r *tableRepository) Create(table *model.Table) error {
	err := r.db.Create(table).Error
	if err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return model.ErrTableAlreadyExists
		}

		return err
	}
	return nil
}

func (r *tableRepository) Delete(id string) error {
	result := r.db.Delete(&model.Table{}, "id = ?", id)

	if result.Error != nil {
		return result.Error
	}

	if result.RowsAffected == 0 {
		return model.ErrTableNotFound
	}

	return nil
}

func (r *tableRepository) FindAll() ([]*model.Table, error) {
	var tables []*model.Table
	if err := r.db.Find(&tables).Error; err != nil {
		return nil, err
	}

	return tables, nil
}
