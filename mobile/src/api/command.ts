import type { APIResponse } from '../_types/api';
import { api } from '../config/axios';

type GetCommandByNumberResponse = {
	number: number;
};

export const getCommandByNumber = async (commandNumber: string | number) => {
	const response = await api.get<APIResponse<GetCommandByNumberResponse>>(
		`/command/${commandNumber}`,
	);
	return response.data;
};
