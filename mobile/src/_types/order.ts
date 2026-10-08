import type { Option } from './product';

export type OrderItems = {
	id: string;
	name: string;
	description?: string;
	amount: number;
	unit_price: number;
	total_price: number;
	notes?: string;
	options?: Option[];
};

export interface Order {
	id: string;
	number: number;
	status: string;
	origin: string;
	type: string;
	priority: string;
	client_cpf?: string;
	client_name?: string;
	client_phone?: string;
	table_number?: number;
	command_number?: number;
	subtotal: number;
	discount: number;
	delivery_tax?: number;
	service_tax: number;
	total_price: number;
	created_at: string;
	updated_at: string;
	items: OrderItems[];
}
