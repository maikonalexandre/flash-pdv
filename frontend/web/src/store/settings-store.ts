import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

type SettingsStoreActions = {
	setServerURL: (url: string) => void;
	resetServerURL: () => void;
};

type SettingsStore = {
	serverURL: string | null | undefined;
	actions: SettingsStoreActions;
};

export const useSettingsStore = create<SettingsStore>()(
	persist(
		immer((set) => ({
			serverURL: null,

			actions: {
				setServerURL: (url: string) =>
					set((state) => {
						state.serverURL = url;
					}),
				resetServerURL: () =>
					set((state) => {
						state.serverURL = null;
					}),
			},
		})),

		{
			name: 'settings-storage',

			storage: createJSONStorage(() => localStorage),

			partialize: (state) => ({
				serverURL: state.serverURL,
			}),
		},
	),
);

export const useServerURL = () => useSettingsStore((state) => state.serverURL);

export const useSettingsStoreActions = () =>
	useSettingsStore((state) => state.actions);
