/** biome-ignore-all lint/suspicious/noArrayIndexKey: <index isn't the same> */
import { Text, TouchableOpacity, View } from 'react-native';
import { cn } from '../../utils/cn';

interface KeypadButtonProps
	extends React.ComponentProps<typeof TouchableOpacity> {
	label: string;
}

interface KeypadProps {
	onPress?: (value: string) => void;
	onNext?: () => void;
	onBack?: () => void;
}

const KeypadButton = ({ label, className, ...rest }: KeypadButtonProps) => {
	return (
		<View className="p-1 w-1/3">
			<TouchableOpacity
				className={cn('bg-zinc-200 items-center py-4 rounded-xs', className)}
				{...rest}
			>
				<Text>{label}</Text>
			</TouchableOpacity>
		</View>
	);
};

export const Keypad = ({ onBack, onNext, onPress }: KeypadProps) => {
	return (
		<View className="flex-row flex-wrap">
			{Array.from({ length: 9 }).map((_, i) => (
				<KeypadButton
					key={i}
					label={(i + 1).toString()}
					onPress={() => onPress?.((i + 1).toString())}
				/>
			))}

			<KeypadButton label="<" className="bg-zinc-300" onPress={onBack} />
			<KeypadButton label="0" onPress={() => onPress?.('0')} />
			<KeypadButton label=">" className="bg-emerald-400" onPress={onNext} />
		</View>
	);
};
