import type { Option } from './product';

export type OrderItems = {
	id: string;
	name: string;
	amount: number;
	unit_price: number;
	total_price: number;
	notes?: string;
	options?: Option[];
};

export type PaymentMethod =
	| 'DINHEIRO'
	| 'CARTAO_CREDITO'
	| 'CARTAO_DEBITO'
	| 'PIX';

export type Payment = {
	id: string;
	method: PaymentMethod;
	amount: number;
	amount_received?: number;
	change_amount?: number;
};

export interface Order {
	id: string;
	number: number;
	status: string;
	origin: string;
	type: string;
	priority: string;
	operator_id: string;
	operator: Operator;
	client_cpf?: string;
	client_name?: string;
	client_phone?: string;
	table_number?: number;
	command_number?: number;
	delivery_address_street?: string;
	delivery_address_number?: string;
	delivery_address_district?: string;
	delivery_address_city?: string;
	delivery_address_state?: string;
	delivery_address_postal_code?: string;
	delivery_address_reference?: string;
	subtotal: number;
	discount: number;
	delivery_tax?: number;
	service_tax: number;
	total_price: number;
	created_at: string;
	updated_at: string;
	items: OrderItems[];
	payments?: Payment[];
}

export interface Operator {
	id: string;
	created_at: string;
	updated_at: string;
	name: string;
	login: string;
	role: string;
}
