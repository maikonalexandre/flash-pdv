package repository

import (
	"flash-pdv/src/model"
	"fmt"

	"gorm.io/gorm"
)

type OrderRepository interface {
	Create(order *model.Order) error
	Update(order *model.Order) error
	List(filters model.OrderFilters) ([]model.Order, error)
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

func (r *orderRepository) Update(order *model.Order) error {
	result := r.db.Model(&model.Order{}).Where("id = ?", order.ID).Updates(order)

	if result.Error != nil {
		fmt.Printf("error %s", result.Error)
		return result.Error
	}

	if result.RowsAffected == 0 {
		return model.ErrOrderNotFound
	}

	return nil
}

func (r *orderRepository) List(filters model.OrderFilters) ([]model.Order, error) {
	var orders []model.Order
	query := r.db.Model(&model.Order{})

	if filters.TableNumber != 0 {
		query = query.Where("table_number = ?", filters.TableNumber)
	}

	if filters.Status != "" && filters.Status != "0" {
		query = query.Where("status = ?", filters.Status)
	}

	if filters.Type != "" {
		query = query.Where("type = ?", filters.Type)
	}

	if err := query.Debug().Find(&orders).Error; err != nil {
		return nil, err
	}

	return orders, nil
}
