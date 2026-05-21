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
	Close: { element: <X size={14} />, function: () => Quit() },
	ToggleMax: {
		element: <SquareIcon size={14} />,
		function: () => WindowToggleMaximise(),
	},
	Min: {
		element: <MinusIcon size={14} />,
		function: () => WindowMinimise(),
	},
};

export function FrameAction({ type, className }: ActionProps) {
	return (
		<button
			type="button"
			onClick={Variants[type].function}
			className={cn('p-0.5 rounded-full', className)}
		>
			{Variants[type].element}
		</button>
	);
}
