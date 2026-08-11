import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { MMKVStorage } from '../config/mmkv';

type AuthStoreActions = {
	setAuthToken: (token: string) => void;
};

type AuthStore = {
	authToken: string | null | undefined;
	actions: AuthStoreActions;
};

export const useAuthStore = create<AuthStore>()(
	persist(
		immer((set) => ({
			authToken: null,
			actions: {
				setAuthToken: (token: string) =>
					set((state) => {
						state.authToken = token;
						console.log('Token atualizado:', token);
					}),
			},
		})),
		{
			name: 'auth-storage',
			storage: MMKVStorage,

			partialize: (state) => ({
				authToken: state.authToken,
			}),
		},
	),
);

export const useAuthStoreActions = () => useAuthStore((state) => state.actions);
