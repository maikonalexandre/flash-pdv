package repository

import (
	"flash-pdv/src/model"

	"gorm.io/gorm"
)

type ProductRepository interface {
	Create(product *model.Product) error
	Delete(id string) error
	// Update(product *model.Product) error
	// FindAll() ([]*model.Product, error)
}

type productRepository struct {
	db *gorm.DB
}

func NewProductRepository(db *gorm.DB) ProductRepository {
	return &productRepository{db: db}
}

func (r *productRepository) Create(product *model.Product) error {
	return r.db.Omit("Categories.*").Create(product).Error
}

// func (r *productRepository) Update(product *model.Product) error {
// 	return r.db.Save(product).Error
// }

func (r *productRepository) Delete(id string) error {
	result := r.db.Delete(&model.Product{}, "id = ?", id)

	if result.Error != nil {
		return result.Error
	}

	if result.RowsAffected == 0 {
		return model.ErrProductNotFound
	}

	return nil
}

// func (r *productRepository) FindAll() ([]*model.Product, error) {
// 	var products []*model.Product
// 	if err := r.db.Find(&products).Error; err != nil {
// 		return nil, err
// 	}

// 	return products, nil
// }
