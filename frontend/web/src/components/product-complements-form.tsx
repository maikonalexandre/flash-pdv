import { Check, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import type { Modifier, Option, Product } from '@/_types/product';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';

type SelectedOption = { id: string; name: string; price: number };

type ProductComplementsFormProps = {
	product: Product;
	onCancel: () => void;
	onConfirm: (selection: {
		amount: number;
		notes: string;
		options: SelectedOption[];
	}) => void;
};

const getSelectionHelpText = (modifier: Modifier) => {
	if (modifier.max_selections === 1) return 'Selecione uma opção';
	if (modifier.min_selections > 0)
		return `Selecione pelo menos ${modifier.min_selections} opções`;
	return `Selecione até ${modifier.max_selections} opções`;
};

export const ProductComplementsForm = ({
	product,
	onCancel,
	onConfirm,
}: ProductComplementsFormProps) => {
	// Backend currently returns a zero UUID for every modifier group's `id` (a
	// pre-existing bug shared with mobile), so groups can't be keyed by id —
	// their position in `product.modifiers` is the only stable key available.
	const [selections, setSelections] = useState<
		Record<number, SelectedOption[]>
	>({});
	const [amount, setAmount] = useState(1);
	const [notes, setNotes] = useState('');

	const toggleOption = (
		groupIndex: number,
		modifier: Modifier,
		option: Option,
	) => {
		setSelections((prev) => {
			const current = prev[groupIndex] ?? [];
			const alreadySelected = current.some((o) => o.id === option.id);

			if (alreadySelected) {
				return {
					...prev,
					[groupIndex]: current.filter((o) => o.id !== option.id),
				};
			}

			if (modifier.max_selections === 1) {
				return {
					...prev,
					[groupIndex]: [
						{ id: option.id, name: option.name, price: option.price },
					],
				};
			}

			if (current.length >= modifier.max_selections) {
				return prev;
			}

			return {
				...prev,
				[groupIndex]: [
					...current,
					{ id: option.id, name: option.name, price: option.price },
				],
			};
		});
	};

	const handleConfirm = () => {
		onConfirm({ amount, notes, options: Object.values(selections).flat() });
	};

	return (
		<div className="flex flex-col h-full gap-4">
			<div className="shrink-0">
				<h3 className="text-lg font-semibold">{product.name}</h3>
				<p className="text-sm text-zinc-500 mt-1">{product.description}</p>
				<p className="text-base font-semibold text-zinc-900 mt-3">
					{toDecimalCurrency(product.price)}
				</p>
			</div>

			<div className="flex flex-col gap-4 flex-1 min-h-0 overflow-y-auto">
				{product.modifiers.map((modifier, groupIndex) => (
					<div key={`modifier-${groupIndex}`}>
						<div className="flex justify-between items-baseline">
							<span className="font-medium">{modifier.name}</span>
							<span className="text-xs text-zinc-400">
								{getSelectionHelpText(modifier)}
							</span>
						</div>
						<div className="mt-1 flex flex-col gap-1">
							{modifier.options.map((option) => {
								const isSelected = (selections[groupIndex] ?? []).some(
									(o) => o.id === option.id,
								);

								return (
									<button
										key={option.id}
										type="button"
										onClick={() => toggleOption(groupIndex, modifier, option)}
										className={cn(
											'flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left',
											isSelected ? 'bg-blue-50' : 'hover:bg-zinc-50',
										)}
									>
										<span className="flex items-center gap-2">
											<span
												className={cn(
													'flex size-4 shrink-0 items-center justify-center rounded-sm border',
													isSelected
														? 'bg-primary border-primary text-primary-foreground'
														: 'border-input',
												)}
											>
												{isSelected && <Check size={12} />}
											</span>
											{option.name}
										</span>
										<span className="text-sm text-zinc-500">
											{toDecimalCurrency(option.price)}
										</span>
									</button>
								);
							})}
						</div>
					</div>
				))}
			</div>

			<div className="shrink-0 border-t pt-4 flex flex-col gap-4">
				<div className="flex items-center justify-between">
					<span className="font-medium">Quantidade</span>
					<div className="flex items-center gap-3">
						<Button
							type="button"
							variant="outline"
							size="icon-sm"
							onClick={() => setAmount((a) => Math.max(1, a - 1))}
						>
							<Minus size={14} />
						</Button>
						<span className="w-6 text-center">{amount}</span>
						<Button
							type="button"
							variant="outline"
							size="icon-sm"
							onClick={() => setAmount((a) => a + 1)}
						>
							<Plus size={14} />
						</Button>
					</div>
				</div>

				<Textarea
					placeholder="Observações (opcional)"
					value={notes}
					onChange={(e) => setNotes(e.target.value)}
				/>

				<div className="flex gap-2 justify-end">
					<Button type="button" variant="outline" onClick={onCancel}>
						Voltar
					</Button>
					<Button type="button" onClick={handleConfirm}>
						Adicionar ao carrinho
					</Button>
				</div>
			</div>
		</div>
	);
};
