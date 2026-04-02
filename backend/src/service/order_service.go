package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
)

type OrderService interface {
	Create(operatorId string, input dto.CreateOrderInput) error
}

type orderService struct {
	repo repository.OrderRepository
}

func NewOrderService(repo repository.OrderRepository) OrderService {
	return &orderService{repo: repo}
}

func (s *orderService) Create(operatorId string, input dto.CreateOrderInput) error {
	// if input.Type == "DELIVERY" {
	// 	if input.DeliveryAddressStreet == "" {
	// 	}
	// 	if input.DeliveryAddressNumber == "" {
	// 	}
	// 	if input.DeliveryAddressDistrict == "" {
	// 	}
	// 	if input.DeliveryAddressCity == "" {
	// 	}
	// 	if input.DeliveryAddressState == "" {
	// 	}
	// 	if input.DeliveryAddressPostalCode == "" {
	// 	}
	// 	if input.DeliveryAddressReference == "" {
	// 	}
	// }

	// if input.Type == "MESA" {
	// 	if input.TableNumber == nil {
	// 	}
	// }

	var subtotal uint = 0

	for _, p := range input.Products {
		var modifiersTotalPrice uint

		for _, m := range p.Modifiers {
			for _, op := range m.Options {
				modifiersTotalPrice += op.Price
			}
		}

		subtotal += modifiersTotalPrice + p.Price
	}

	order := &model.Order{
		Type:     input.Type,
		Priority: input.Priority,

		ClientCPF:   input.ClientCPF,
		ClientName:  input.ClientName,
		ClientPhone: input.ClientPhone,

		TableNumber: input.TableNumber,
		OperatorID:  operatorId,

		DeliveryAddressStreet:     input.DeliveryAddressStreet,
		DeliveryAddressNumber:     input.DeliveryAddressNumber,
		DeliveryAddressDistrict:   input.DeliveryAddressDistrict,
		DeliveryAddressCity:       input.DeliveryAddressCity,
		DeliveryAddressState:      input.DeliveryAddressState,
		DeliveryAddressPostalCode: input.DeliveryAddressPostalCode,
		DeliveryAddressReference:  input.DeliveryAddressReference,

		Products: input.Products,

		DeliveryTax: input.DeliveryTax,
		Discount:    input.Discount,
		ServiceTax:  input.ServiceTax,

		Subtotal:   subtotal,
		TotalPrice: subtotal - input.Discount + input.DeliveryTax + input.ServiceTax,
	}

	return s.repo.Create(order)
}
