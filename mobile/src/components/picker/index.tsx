import Lucide from '@react-native-vector-icons/lucide';
import { useState } from 'react';
import {
	Modal,
	Pressable,
	Text,
	TouchableOpacity,
	TouchableWithoutFeedback,
	View,
} from 'react-native';

interface PickerProps {
	options: { label: string; value: string }[];
	onSelect: (option: { label: any; value: any }) => void;
	title: string;
}

export const Picker = (props: PickerProps) => {
	const [visible, setVisible] = useState<boolean>(false);

	const togglePicker = () => {
		setVisible(!visible);
	};

	const handleSelect = (option: { label: string; value: string }) => {
		props.onSelect(option);
		setVisible(false);
	};

	return (
		<View>
			<Pressable onPress={() => togglePicker()}>
				<View className="flex-row justify-between items-end">
					<Text className="font-medium">{props.title}</Text>
					<Lucide name="chevron-down" />
				</View>
			</Pressable>

			<Modal visible={visible} transparent>
				<View className="h-full justify-center p-8">
					<TouchableWithoutFeedback onPress={() => setVisible(false)}>
						<View className="absolute inset-0 bg-black/30" />
					</TouchableWithoutFeedback>

					<View className="bg-zinc-50 shadow-lg px-6 py-4 rounded-lg">
						<Text className="font-medium text-zinc-700">
							Selecione uma opção:
						</Text>
						<View className="mt-2">
							{props.options.map((option) => (
								<TouchableOpacity
									key={option.value}
									onPress={() => handleSelect(option)}
									className="py-1 "
								>
									<Text className="text-zinc-600">{option.label}</Text>
								</TouchableOpacity>
							))}
						</View>
					</View>
				</View>
			</Modal>
		</View>
	);
};
