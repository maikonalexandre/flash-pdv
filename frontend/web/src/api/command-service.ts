import type { APIResponse } from '@/_types/api';
import type { Command } from '@/_types/command';
import { api } from '@/config/axios';

const list = async () => {
	const response = await api.get<APIResponse<Command[]>>('/command');
	return response.data;
};

export const CommandService = { list };
