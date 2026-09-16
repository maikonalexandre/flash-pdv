package repository

import (
	"errors"
	"flash-pdv/src/model"

	"gorm.io/gorm"
)

type TableRepository interface {
	Create(table *model.Table) error
	CreateBatch(tables []*model.Table) error
	FindAll() ([]*model.Table, error)
	Delete(id string) error
	GetTableById(id string) (model.Table, error)
	GetTableByNumber(number uint) (model.Table, error)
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

func (r *tableRepository) CreateBatch(tables []*model.Table) error {
	err := r.db.Create(&tables).Error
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

func (r *tableRepository) GetTableById(id string) (model.Table, error) {
	var table model.Table
	if err := r.db.First(&table, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.Table{}, model.ErrTableNotFound
		}
		return model.Table{}, err
	}

	return table, nil
}

func (r *tableRepository) GetTableByNumber(number uint) (model.Table, error) {
	var table model.Table
	if err := r.db.First(&table, "number = ?", number).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.Table{}, model.ErrTableNotFound
		}
		return model.Table{}, err
	}

	return table, nil
}
