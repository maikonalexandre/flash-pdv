import type { APIResponse } from '../_types/api';
import { api } from '../config/axios';

type GetTableByNumberResponse = {
	number: number;
};

export const getTableByNumber = async (tableNumber: string | number) => {
	const response = await api.get<APIResponse<GetTableByNumberResponse>>(
		`/table/${tableNumber}`,
	);
	return response.data;
};
