import type { APIResponse } from '@/_types/api';
import type { OptionCategory } from '@/_types/option';
import { api } from '@/config/axios';

const list = async () => {
	const response =
		await api.get<APIResponse<OptionCategory[]>>('/option-categories');
	return response.data;
};

export type CreateOptionCategoryInput = {
	name: string;
	description?: string;
};

const create = async (input: CreateOptionCategoryInput) => {
	const response = await api.post('/option-category', input);
	return response.data;
};

const remove = async (id: string) => {
	const response = await api.delete(`/option-category/${id}`);
	return response.data;
};

export const OptionCategoryService = { list, create, remove };
