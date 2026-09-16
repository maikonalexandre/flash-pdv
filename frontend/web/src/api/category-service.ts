import type { APIResponse } from '@/_types/api';
import type { Category } from '@/_types/category';
import { api } from '@/config/axios';

const list = async () => {
	const response = await api.get<APIResponse<Category[]>>('/categories');
	return response.data;
};

export const CategoryService = { list };
