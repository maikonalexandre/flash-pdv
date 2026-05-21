import type { APIResponse } from '@/_types/api';
import { api } from '@/config/axios';

const login = async (data: { login: string; pin: string }) => {
	console.log('LOG', data.login, data.pin);
	const response = await api.post<APIResponse<{ token: string }>>(
		'/auth/login',
		data,
	);
	return response.data;
};

export const AuthService = {
	login,
};
