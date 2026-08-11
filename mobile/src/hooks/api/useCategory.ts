import useSWR from 'swr';
import type { APIResponse } from '../../_types/api';
import { api } from '../../config/axios';

type CategoryResponse = {
	id: string;
	name: string;
	description?: string;
};

export const useCategory = () => {
	return useSWR('/categories', async (url) => {
		const response = await api.get<APIResponse<CategoryResponse[]>>(url);
		return response.data;
	});
};
