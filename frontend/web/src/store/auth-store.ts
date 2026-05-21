import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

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
			storage: createJSONStorage(() => localStorage),

			partialize: (state) => ({
				authToken: state.authToken,
			}),
		},
	),
);

export const useAuthStoreActions = () => useAuthStore((state) => state.actions);
