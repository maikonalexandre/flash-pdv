import { MinusIcon, SquareIcon, X } from 'lucide-react';

import {
	Quit,
	WindowMinimise,
	WindowToggleMaximise,
} from '../../../../wailsjs/runtime/runtime';
import { cn } from '../../../lib/utils';

interface ActionProps extends React.HTMLProps<HTMLButtonElement> {
	type: keyof typeof Variants;
}

const Variants = {
	Close: {
		label: 'Fechar',
		element: <X size={16} />,
		function: () => Quit(),
		className: 'hover:bg-destructive hover:text-white',
	},
	ToggleMax: {
		label: 'Maximizar',
		element: <SquareIcon size={12} />,
		function: () => WindowToggleMaximise(),
		className: 'hover:bg-accent hover:text-ink',
	},
	Min: {
		label: 'Minimizar',
		element: <MinusIcon size={16} />,
		function: () => WindowMinimise(),
		className: 'hover:bg-accent hover:text-ink',
	},
};

export function FrameAction({ type, className }: ActionProps) {
	const variant = Variants[type];
	return (
		<button
			type="button"
			aria-label={variant.label}
			title={variant.label}
			onClick={variant.function}
			className={cn(
				'flex w-11 items-center justify-center text-muted-foreground outline-none transition-colors focus-visible:bg-accent',
				variant.className,
				className,
			)}
		>
			{variant.element}
		</button>
	);
}
