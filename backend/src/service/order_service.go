package service

import (
	"encoding/json"
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"fmt"

	"github.com/google/uuid"
)

type OrderService interface {
	Create(operatorId uuid.UUID, input dto.CreateOrderInput) error
	Approve(id uuid.UUID) error
	Working(id uuid.UUID) error
	Ready(id uuid.UUID) error
	OutForDelivery(id uuid.UUID) error
	Completed(id uuid.UUID) error
	Canceled(id uuid.UUID) error
	List(filters model.OrderFilters) ([]dto.OrderOutput, error)
	AddProduct(id uuid.UUID, input []dto.OrderProductInput) error
}

type orderService struct {
	repo repository.OrderRepository
}

func NewOrderService(repo repository.OrderRepository) OrderService {
	return &orderService{repo: repo}
}

func (s *orderService) Create(operatorId uuid.UUID, input dto.CreateOrderInput) error {
	var subtotal uint = 0

	for _, p := range input.Products {
		var modifiersTotalPrice uint

		for _, m := range p.Modifiers {
			for _, op := range m.Options {
				modifiersTotalPrice += op.Price
			}
		}

		subtotal += modifiersTotalPrice + (p.Price * p.Amount)
	}

	products, err := json.Marshal(input.Products)
	if err != nil {
		return fmt.Errorf("error while marshaling products: %w", err)
	}

	order := &model.Order{
		Type:     input.Type,
		Priority: input.Priority,

		ClientCPF:   input.ClientCPF,
		ClientName:  input.ClientName,
		ClientPhone: input.ClientPhone,

		OperatorID: &operatorId,

		Products: json.RawMessage(products),

		Discount:   input.Discount,
		ServiceTax: input.ServiceTax,

		Subtotal:   subtotal,
		TotalPrice: subtotal - input.Discount + input.DeliveryTax + input.ServiceTax,
	}

	if input.Type == "MESA" {
		order.TableNumber = input.TableNumber
	}

	if input.Type == "DELIVERY" {
		order.DeliveryAddressStreet = input.DeliveryAddressStreet
		order.DeliveryAddressNumber = input.DeliveryAddressNumber
		order.DeliveryAddressDistrict = input.DeliveryAddressDistrict
		order.DeliveryAddressCity = input.DeliveryAddressCity
		order.DeliveryAddressState = input.DeliveryAddressState
		order.DeliveryAddressPostalCode = input.DeliveryAddressPostalCode
		order.DeliveryAddressReference = input.DeliveryAddressReference

		order.DeliveryTax = input.DeliveryTax
	}

	return s.repo.Create(order)
}

func (s *orderService) Approve(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "CONFIRMADO",
	}

	return s.repo.Update(order)
}

func (s *orderService) Working(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "EM_PREPARO",
	}

	return s.repo.Update(order)
}

func (s *orderService) Ready(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "PRONTO",
	}

	return s.repo.Update(order)
}

func (s *orderService) OutForDelivery(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "SAIU_ENTREGA",
	}

	return s.repo.Update(order)
}

func (s *orderService) Completed(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "FINALIZADO",
	}

	return s.repo.Update(order)
}

func (s *orderService) Canceled(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "CANCELADO",
	}

	return s.repo.Update(order)
}

func (s *orderService) List(filters model.OrderFilters) ([]dto.OrderOutput, error) {
	orders, err := s.repo.List(filters)
	if err != nil {
		return nil, err
	}

	output := make([]dto.OrderOutput, len(orders))

	for i, o := range orders {
		output[i] = dto.OrderOutput{
			ID:       o.ID,
			Number:   o.Number,
			Status:   o.Status,
			Type:     o.Type,
			Priority: o.Priority,

			ClientCPF:   o.ClientCPF,
			ClientName:  o.ClientName,
			ClientPhone: o.ClientPhone,

			DeliveryAddressStreet:     o.DeliveryAddressStreet,
			DeliveryAddressNumber:     o.DeliveryAddressNumber,
			DeliveryAddressDistrict:   o.DeliveryAddressDistrict,
			DeliveryAddressCity:       o.DeliveryAddressCity,
			DeliveryAddressState:      o.DeliveryAddressState,
			DeliveryAddressPostalCode: o.DeliveryAddressPostalCode,
			DeliveryAddressReference:  o.DeliveryAddressReference,

			Products:    o.Products,
			Subtotal:    o.Subtotal,
			Discount:    o.Discount,
			DeliveryTax: o.DeliveryTax,
			ServiceTax:  o.ServiceTax,
			TotalPrice:  o.TotalPrice,

			CreatedAt: o.CreatedAt,
			UpdatedAt: o.UpdatedAt,

			Origin: o.Origin,
		}

		if o.TableNumber != nil {
			output[i].TableNumber = *o.TableNumber
		}
	}

	return output, nil
}

func (s *orderService) AddProduct(id uuid.UUID, input []dto.OrderProductInput) error {
	order, _ := s.repo.GetOrderById(id)
	var currentProducts []dto.OrderProductInput

	if order.Products != nil {
		json.Unmarshal(order.Products, &currentProducts) // Tratar error
	}

	var newProducts = make([]dto.OrderProductInput, len(input))
	var newProductsSubtotal uint = 0

	for i, p := range input {
		// verificar se o produto existe
		var modifiersTotalPrice uint

		for _, m := range p.Modifiers {
			for _, op := range m.Options {
				modifiersTotalPrice += op.Price
			}
		}

		newProductsSubtotal += modifiersTotalPrice + (p.Price * p.Amount)

		newProducts[i] = dto.OrderProductInput{
			ID:          p.ID,
			Name:        p.Name,
			Description: p.Description,
			Price:       p.Price,
			Categories:  p.Categories,
			Amount:      p.Amount,
			Modifiers:   p.Modifiers,
		}

	}

	products := append(currentProducts, newProducts...)
	// total := order.Subtotal + newProductsSubtotal

	subtotal := order.Subtotal + newProductsSubtotal
	total := subtotal - order.Discount + order.DeliveryTax + order.ServiceTax

	s.repo.AddProduct(order.ID, total, subtotal, products) // tratar erro
	return nil
}
