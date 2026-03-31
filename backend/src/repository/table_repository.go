package repository

import (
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
	return r.db.Create(table).Error
}

func (r *tableRepository) Delete(id string) error {
	return r.db.Delete(&model.Table{}, "id = ?", id).Error
}

func (r *tableRepository) FindAll() ([]*model.Table, error) {
	var tables []*model.Table
	if err := r.db.Find(&tables).Error; err != nil {
		return nil, err
	}

	return tables, nil
}
