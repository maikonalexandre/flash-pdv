package repository

import (
	"flash-pdv/src/model"

	"gorm.io/gorm"
)

type ModifiersGroupRepository interface {
	Create(modifiersGroup *model.ModifiersGroup) error
	Delete(id string) error
	// FindAll() ([]*model.ModifiersGroup, error)
}

type modifiersGroupRepository struct {
	db *gorm.DB
}

func NewModifiersGroupRepository(db *gorm.DB) ModifiersGroupRepository {
	return &modifiersGroupRepository{db: db}
}

func (r *modifiersGroupRepository) Create(modifiersGroup *model.ModifiersGroup) error {
	return r.db.Create(modifiersGroup).Error
}

func (r *modifiersGroupRepository) Delete(id string) error {
	return r.db.Delete(&model.ModifiersGroup{}, "id = ?", id).Error
}

// func (r *modifiersGroupRepository) FindAll() ([]*model.ModifiersGroup, error) {
// 	var modifiersGroups []*model.ModifiersGroup
// 	if err := r.db.Find(&modifiersGroups).Error; err != nil {
// 		return nil, err
// 	}

// 	return modifiersGroups, nil
// }
