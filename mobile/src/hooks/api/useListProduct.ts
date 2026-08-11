import useSWR from 'swr';
import type { APIResponse } from '../../_types/api';
import type { Product } from '../../_types/product';
import { api } from '../../config/axios';

type ListProductResponse = Product;

export const useListProduct = ({
	categoryId,
	name,
}: {
	categoryId?: string;
	name?: string;
}) => {
	return useSWR([`/product/list`, categoryId, name], async ([url]) => {
		const response = await api.get<APIResponse<ListProductResponse[]>>(url, {
			params: {
				category_id: categoryId,
				name: name,
			},
		});
		return response.data;
	});
};
