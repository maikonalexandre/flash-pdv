import { CircleAlert, TriangleAlert } from 'lucide-react';
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useReducer,
	useRef,
} from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type State = {
	open: boolean;
	title: string;
	description: string;
	/** Text of the confirm button. Name the action ("Remover item"), not "Confirmar". */
	confirmLabel?: string;
	/** Text of the dismiss button. */
	cancelLabel?: string;
	/** `danger` paints the confirm button as a destructive action. */
	tone?: 'default' | 'danger';
};

type ConfirmationContextProps = {
	requestConfirmation: (
		request: Omit<State, 'open'>,
	) => Promise<'confirmed' | 'canceled'>;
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
			return { open: true, ...action.payload };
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
			requestConfirmation: (request: Omit<State, 'open'>) => {
				dispatch({ type: 'request-confirmation', payload: request });

				return new Promise<'confirmed' | 'canceled'>((resolve) => {
					ref.current = resolve;
				});
			},
		};
	}, []);

	return (
		<ConfirmationContext.Provider value={value}>
			<div>
				<Dialog open={state.open} onOpenChange={() => onClose('canceled')}>
					<DialogContent className="sm:max-w-md" showCloseButton={false}>
						<div className="flex gap-4">
							<span
								className={cn(
									'flex size-10 shrink-0 items-center justify-center rounded-full',
									state.tone === 'danger'
										? 'bg-destructive/10 text-destructive'
										: 'bg-primary/10 text-primary',
								)}
							>
								{state.tone === 'danger' ? (
									<TriangleAlert size={20} />
								) : (
									<CircleAlert size={20} />
								)}
							</span>
							<DialogHeader className="pr-0 pt-1.5">
								<DialogTitle className="text-lg">{state.title}</DialogTitle>
								<DialogDescription className="text-[15px]">
									{state.description}
								</DialogDescription>
							</DialogHeader>
						</div>
						<DialogFooter className="mt-1">
							<Button
								variant="outline"
								type="button"
								onClick={() => onClose('canceled')}
							>
								{state.cancelLabel ?? 'Voltar'}
							</Button>
							<Button
								type="button"
								autoFocus={state.tone !== 'danger'}
								variant={state.tone === 'danger' ? 'destructive' : 'default'}
								onClick={() => onClose('confirmed')}
							>
								{state.confirmLabel ?? 'Confirmar'}
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>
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
