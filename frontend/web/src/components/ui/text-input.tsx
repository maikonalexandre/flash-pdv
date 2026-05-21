import type { HTMLInputTypeAttribute } from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';
import {
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from './form';
import { Input } from './input';

interface TextInput<T extends FieldValues> {
	control: Control<T>;
	name: Path<T>;
	label?: string;
	placeholder?: string;
	required?: boolean;
	className?: string;
	type?: HTMLInputTypeAttribute;
}

export const TextInput = <T extends FieldValues>({
	control,
	name,
	label,
	placeholder,
	type = 'text',
	className = '',
	required = false,
}: TextInput<T>) => {
	return (
		<FormField
			control={control}
			name={name}
			render={({ field }) => {
				return (
					<FormItem className={className}>
						<FormLabel className="text-zinc-700">
							{label} {required && '*'}
						</FormLabel>
						<FormControl>
							<Input
								className="rounded"
								type={type}
								placeholder={placeholder}
								{...field}
							/>
						</FormControl>
						<FormMessage className="text-xs" />
					</FormItem>
				);
			}}
		/>
	);
};
