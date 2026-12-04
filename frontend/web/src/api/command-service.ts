import type { APIResponse } from '@/_types/api';
import type { Command } from '@/_types/command';
import { api } from '@/config/axios';

const list = async () => {
	const response = await api.get<APIResponse<Command[]>>('/command');
	return response.data;
};

const create = async (number: number) => {
	const response = await api.post<APIResponse<Command>>('/command', {
		number,
	});
	return response.data;
};

const createBatch = async (numbers: number[]) => {
	const response = await api.post<APIResponse<Command[]>>('/command/batch', {
		numbers,
	});
	return response.data;
};

const remove = async (id: string) => {
	const response = await api.delete(`/command/${id}`);
	return response.data;
};

export const CommandService = { list, create, createBatch, remove };
