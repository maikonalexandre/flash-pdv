import axios from 'axios';
import { useAuthStore } from '../store/auth-store';
import { useSettingsStore } from '../store/settings-store';

export const api = axios.create({
	baseURL: `${useSettingsStore.getState().serverURL}/api`,
	headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
	const token = useAuthStore.getState().authToken;

	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}

	return config;
});

export const fetcher = (url: string) => api.get(url).then((res) => res.data);
