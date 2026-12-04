import type { APIResponse } from '@/_types/api';
import type { Table } from '@/_types/table';
import { api } from '@/config/axios';

const list = async () => {
	const response = await api.get<APIResponse<Table[]>>('/table');
	return response.data;
};

const create = async (number: number) => {
	const response = await api.post<APIResponse<Table>>('/table', { number });
	return response.data;
};

const createBatch = async (numbers: number[]) => {
	const response = await api.post<APIResponse<Table[]>>('/table/batch', {
		numbers,
	});
	return response.data;
};

const remove = async (id: string) => {
	const response = await api.delete(`/table/${id}`);
	return response.data;
};

export const TableService = { list, create, createBatch, remove };
