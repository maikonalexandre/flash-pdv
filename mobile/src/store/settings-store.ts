import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { MMKVStorage } from '../config/mmkv';

type SettingsStoreActions = {
	setServerURL: (url: string) => void;
	setOrderType: (orderType: {
		label: string;
		value: 'MESA' | 'COMANDA';
	}) => void;
};

type SettingsStore = {
	serverURL: string | null | undefined;
	orderType: { label: string; value: 'MESA' | 'COMANDA' };
	actions: SettingsStoreActions;
};

export const useSettingsStore = create<SettingsStore>()(
	persist(
		immer((set) => ({
			serverURL: null,
			orderType: { label: 'Mesa', value: 'MESA' },
			actions: {
				setServerURL: (url: string) =>
					set((state) => {
						state.serverURL = url;
					}),
				setOrderType: (orderType: {
					label: string;
					value: 'MESA' | 'COMANDA';
				}) =>
					set((state) => {
						state.orderType = orderType;
					}),
			},
		})),
		{
			name: 'settings-storage',
			storage: MMKVStorage,

			partialize: (state) => ({
				serverURL: state.serverURL,
				orderType: state.orderType,
			}),
		},
	),
);

export const useServerURL = () => useSettingsStore((state) => state.serverURL);
export const useSettingsStoreActions = () =>
	useSettingsStore((state) => state.actions);
