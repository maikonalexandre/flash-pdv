import type { APIResponse } from '@/_types/api';
import type { Category } from '@/_types/category';
import { api } from '@/config/axios';

const list = async () => {
	const response = await api.get<APIResponse<Category[]>>('/categories');
	return response.data;
};

export type CreateCategoryInput = {
	name: string;
	description?: string;
};

const create = async (input: CreateCategoryInput) => {
	const response = await api.post<APIResponse<Category>>('/category', input);
	return response.data;
};

const remove = async (id: string) => {
	const response = await api.delete(`/category/${id}`);
	return response.data;
};

export const CategoryService = { list, create, remove };
