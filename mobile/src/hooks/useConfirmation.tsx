import { Lucide } from '@react-native-vector-icons/lucide';
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useReducer,
	useRef,
} from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';

type State = {
	open: boolean;
	title: string;
	description: string;
};

type ConfirmationContextProps = {
	requestConfirmation: ({
		title,
		description,
	}: Omit<State, 'open'>) => Promise<'confirmed' | 'canceled'>;
};

export const ConfirmationContext = createContext(
	{} as ConfirmationContextProps,
);

type Action = {
	type: 'request-confirmation' | 'close';
	payload: Omit<State, 'open'>;
};

const reducer = (_: State, action: Action): State => {
	switch (action.type) {
		case 'request-confirmation':
			return {
				open: true,
				description: action.payload.description,
				title: action.payload.title,
			};
		case 'close':
			return { open: false, description: '', title: '' };
	}
};

export const ConfirmationProvider = ({ children }: { children: ReactNode }) => {
	const ref = useRef<(v: 'confirmed' | 'canceled') => void>(() => {});
	const [state, dispatch] = useReducer(reducer, {
		open: false,
		title: '',
		description: '',
	});

	const onClose = useCallback((action: 'confirmed' | 'canceled') => {
		ref.current?.(action);
		dispatch({
			type: 'close',
			payload: { description: '', title: '' },
		});
	}, []);

	const value = useMemo(() => {
		return {
			requestConfirmation: ({ title, description }: Omit<State, 'open'>) => {
				dispatch({
					type: 'request-confirmation',
					payload: {
						description,
						title,
					},
				});

				return new Promise<'confirmed' | 'canceled'>((resolve) => {
					ref.current = resolve;
				});
			},
		};
	}, []);

	return (
		<ConfirmationContext.Provider value={value}>
			<Modal
				transparent
				animationType="slide"
				visible={state.open}
				onRequestClose={() => onClose('canceled')}
			>
				<View className="p-8 h-full justify-center">
					<View className="bg-zinc-50 shadow-lg p-6 rounded-lg">
						<View className="items-center">
							<Lucide name="circle-alert" size={60} color="orange" />
						</View>
						<View className="items-center mt-8">
							<Text className="font-medium text-center">{state.title}</Text>
							<Text className="font-extralight text-zinc-600">
								{state.description}
							</Text>
						</View>
						<View className="flex-row justify-end gap-4 mt-6">
							<TouchableOpacity onPress={() => onClose('canceled')}>
								<Text>Cancelar</Text>
							</TouchableOpacity>
							<TouchableOpacity onPress={() => onClose('confirmed')}>
								<Text>Confirmar</Text>
							</TouchableOpacity>
						</View>
					</View>
				</View>
			</Modal>
			{children}
		</ConfirmationContext.Provider>
	);
};

export const useConfirmation = () => {
	const context = useContext(ConfirmationContext);

	if (context === undefined)
		throw new Error(
			'useConfirmation must be used within a ConfirmationProvider',
		);

	return context;
};
