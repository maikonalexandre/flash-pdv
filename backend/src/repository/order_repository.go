package repository

import (
	"flash-pdv/src/model"

	"gorm.io/gorm"
)

type OrderRepository interface {
	Create(order *model.Order) error
}

type orderRepository struct {
	db *gorm.DB
}

func NewOrderRepository(db *gorm.DB) OrderRepository {
	return &orderRepository{db: db}
}

func (r *orderRepository) Create(order *model.Order) error {
	return r.db.Create(order).Error
}
