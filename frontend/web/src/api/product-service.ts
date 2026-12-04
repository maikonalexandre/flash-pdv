import type { APIResponse } from '@/_types/api';
import type { Product } from '@/_types/product';
import { api } from '@/config/axios';

type ProductListFilters = {
	categoryId?: string;
	name?: string;
};

const list = async ({ categoryId, name }: ProductListFilters) => {
	const response = await api.get<APIResponse<Product[]>>('/product/list', {
		params: {
			category_id: categoryId,
			name,
		},
	});
	return response.data;
};

export type CreateProductInput = {
	name: string;
	description: string;
	/** Cents. */
	price: number;
	category_ids: string[];
	modifiers: {
		name: string;
		type: 'UNICO' | 'MULTIPLO';
		min_selections: number;
		max_selections: number;
		/** Catalog options, in display order. */
		option_ids: string[];
	}[];
};

const create = async (input: CreateProductInput) => {
	const response = await api.post<APIResponse<Product>>('/product', input);
	return response.data;
};

/** Replaces fields, categories and option groups of the product. */
const update = async (id: string, input: CreateProductInput) => {
	const response = await api.put(`/product/${id}`, input);
	return response.data;
};

const remove = async (id: string) => {
	const response = await api.delete(`/product/${id}`);
	return response.data;
};

export const ProductService = { list, create, update, remove };
