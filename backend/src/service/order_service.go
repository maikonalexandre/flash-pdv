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
	}

	return s.repo.Create(order)
}
