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

export const ProductService = { list };
