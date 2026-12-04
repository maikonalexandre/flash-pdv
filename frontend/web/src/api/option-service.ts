import type { APIResponse } from '@/_types/api';
import type { CatalogOption } from '@/_types/option';
import { api } from '@/config/axios';

type OptionListFilters = {
	categoryId?: string;
	name?: string;
};

const list = async ({ categoryId, name }: OptionListFilters = {}) => {
	const response = await api.get<APIResponse<CatalogOption[]>>('/option/list', {
		params: { category_id: categoryId, name },
	});
	return response.data;
};

export type SaveOptionInput = {
	name: string;
	/** Cents. */
	price: number;
	category_id: string;
};

export type CreateOptionInput = SaveOptionInput & {
	/** Product groups the new option joins, at the end of each. */
	group_ids?: string[];
};

const create = async (input: CreateOptionInput) => {
	const response = await api.post<APIResponse<CatalogOption>>('/option', input);
	return response.data;
};

const update = async (id: string, input: SaveOptionInput) => {
	const response = await api.put(`/option/${id}`, input);
	return response.data;
};

const remove = async (id: string) => {
	const response = await api.delete(`/option/${id}`);
	return response.data;
};

export const OptionService = { list, create, update, remove };
