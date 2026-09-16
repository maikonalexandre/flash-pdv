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

type OrderListFilters = {
	tableNumber?: number;
	status?: string;
	type?: 'MESA' | 'DELIVERY';
};

export const list = async ({ tableNumber, status, type }: OrderListFilters) => {
	const response = await api.get<APIResponse<Order[]>>('/order/list', {
		params: {
			table_number: tableNumber,
			status,
			type,
		},
	});
	return response.data;
};

type CreateOrderProps = {
	type: 'MESA' | 'COMANDA';
	priority: 'NORMAL';
	table_number?: number;
	service_tax?: number;
};

const createOrder = async ({
	type,
	priority,
	table_number,
	service_tax,
}: CreateOrderProps) => {
	const response = await api.post('/order', {
		type,
		priority,
		table_number,
		service_tax,
	});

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

export const OrderService = {
	list,
	createOrder,
	getOrderByTableNumber,
	addProducts,
};
