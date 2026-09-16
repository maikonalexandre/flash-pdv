import type { APIResponse } from '@/_types/api';
import type { Order } from '@/_types/order';
import { api } from '@/config/axios';

const getOrderByTableNumber = async (tableNumber: string | number) => {
	const response = await api.get<APIResponse<Order[]>>(`/order/list`, {
		params: {
			table_number: tableNumber,
			status: 'ABERTO',
		},
	});

	return response.data;
};

const getOrderByCommandNumber = async (commandNumber: string | number) => {
	const response = await api.get<APIResponse<Order[]>>(`/order/list`, {
		params: {
			command_number: commandNumber,
			status: 'ABERTO',
		},
	});

	return response.data;
};

const getOrderById = async (orderId: string) => {
	const response = await api.get<APIResponse<Order>>(`/order/${orderId}`);
	return response.data;
};

const getOpenOrder = async (order: Order) => {
	return getOrderById(order.id);
};

type OrderListFilters = {
	tableNumber?: number;
	commandNumber?: number;
	status?: string;
	type?: 'MESA' | 'COMANDA' | 'DELIVERY';
};

export const list = async ({
	tableNumber,
	commandNumber,
	status,
	type,
}: OrderListFilters) => {
	const response = await api.get<APIResponse<Order[]>>('/order/list', {
		params: {
			table_number: tableNumber,
			command_number: commandNumber,
			status,
			type,
		},
	});
	return response.data;
};

type CreateOrderProps = {
	type: 'MESA' | 'COMANDA' | 'DELIVERY';
	priority: 'NORMAL';
	table_number?: number;
	command_number?: number;
	service_tax?: number;
	client_name?: string;
	client_phone?: string;
	client_cpf?: string;
	delivery_address_street?: string;
	delivery_address_number?: string;
	delivery_address_district?: string;
	delivery_address_city?: string;
	delivery_address_state?: string;
	delivery_address_postal_code?: string;
	delivery_address_reference?: string;
};

const createOrder = async (input: CreateOrderProps) => {
	const response = await api.post<APIResponse<Order>>('/order', input);
	return response.data;
};

export type UpdateDeliveryInfoInput = {
	client_name: string;
	client_phone: string;
	client_cpf?: string;
	delivery_address_street: string;
	delivery_address_number: string;
	delivery_address_district: string;
	delivery_address_city?: string;
	delivery_address_state?: string;
	delivery_address_postal_code?: string;
	delivery_address_reference?: string;
};

const updateDeliveryInfo = async (
	orderId: string,
	input: UpdateDeliveryInfoInput,
) => {
	const response = await api.patch(`/order/${orderId}/delivery-info`, input);
	return response.data;
};

export type AddOrderProductOption = {
	id: string;
	name: string;
	price: number;
};

export type AddOrderProductInput = {
	id: string;
	name: string;
	price: number;
	amount: number;
	description: string;
	notes: string;
	options: AddOrderProductOption[];
};

const addProducts = async (
	orderId: string,
	products: AddOrderProductInput[],
) => {
	const response = await api.post(`/order/${orderId}/add/products`, {
		products,
	});

	return response.data;
};

const removeProduct = async (orderId: string, itemId: string) => {
	const response = await api.delete(`/order/${orderId}/products/${itemId}`);
	return response.data;
};

export const OrderService = {
	list,
	createOrder,
	getOrderByTableNumber,
	getOrderByCommandNumber,
	getOrderById,
	getOpenOrder,
	addProducts,
	removeProduct,
	updateDeliveryInfo,
};
