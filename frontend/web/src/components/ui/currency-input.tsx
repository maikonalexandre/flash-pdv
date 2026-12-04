import type { ComponentProps } from 'react';
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	InputGroupText,
} from './input-group';

const formatCentsToBRL = (cents: number) =>
	(cents / 100).toLocaleString('pt-BR', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});

type CurrencyInputProps = Omit<
	ComponentProps<'input'>,
	'value' | 'onChange' | 'type'
> & {
	/** Cents. */
	value: number;
	onChange: (cents: number) => void;
};

/** Money field that types like a register: digits fill from the cents. */
export const CurrencyInput = ({
	value,
	onChange,
	className,
	...props
}: CurrencyInputProps) => (
	<InputGroup className={className}>
		<InputGroupAddon>
			<InputGroupText>R$</InputGroupText>
		</InputGroupAddon>
		<InputGroupInput
			{...props}
			className="tabular"
			type="text"
			inputMode="numeric"
			value={formatCentsToBRL(value ?? 0)}
			onChange={(e) => {
				const digitsOnly = e.target.value.replace(/\D/g, '');
				onChange(digitsOnly ? Number.parseInt(digitsOnly, 10) : 0);
			}}
		/>
	</InputGroup>
);
