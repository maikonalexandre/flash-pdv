package repository

import (
	"errors"
	"flash-pdv/src/model"
	"fmt"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type OrderRepository interface {
	Create(order *model.Order) error
	Update(order *model.Order) error
	GetOrderById(id uuid.UUID) (model.Order, error)
	List(filters model.OrderFilters) ([]model.Order, error)
	AddProduct(id uuid.UUID, total uint, subtotal uint, items []model.OrderItem) error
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
	query := r.db.Model(&model.Order{}).Preload("Items").Preload("Items.Options")

	if filters.TableNumber != 0 {
		query = query.Where("table_number = ?", filters.TableNumber)
	}

	if filters.CommandNumber != 0 {
		query = query.Where("command_number = ?", filters.CommandNumber)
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

func (r *orderRepository) GetOrderById(id uuid.UUID) (model.Order, error) {
	var order model.Order
	if err := r.db.First(&order, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.Order{}, model.ErrOrderNotFound
		}
		return model.Order{}, err
	}

	return order, nil
}

func (r *orderRepository) AddProduct(id uuid.UUID, total uint, subtotal uint, items []model.OrderItem) error {
	return r.db.Transaction(func(tx *gorm.DB) error {

		if err := tx.Create(&items).Error; err != nil {
			return err
		}

		result := tx.Model(&model.Order{}).
			Where("id = ?", id).
			Updates(map[string]any{
				"total_price": total,
				"subtotal":    subtotal,
			})

		if result.Error != nil {
			return result.Error
		}

		if result.RowsAffected == 0 {
			return model.ErrOrderNotFound
		}

		return nil
	})
}
