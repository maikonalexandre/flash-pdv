import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';
import type { Modifier, Option, Product } from '@/_types/product';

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
	const [selections, setSelections] = useState<Record<string, SelectedOption[]>>({});
	const [amount, setAmount] = useState(1);
	const [notes, setNotes] = useState('');

	const toggleOption = (modifier: Modifier, option: Option) => {
		setSelections((prev) => {
			const current = prev[modifier.id] ?? [];
			const alreadySelected = current.some((o) => o.id === option.id);

			if (alreadySelected) {
				return {
					...prev,
					[modifier.id]: current.filter((o) => o.id !== option.id),
				};
			}

			if (modifier.max_selections === 1) {
				return {
					...prev,
					[modifier.id]: [{ id: option.id, name: option.name, price: option.price }],
				};
			}

			if (current.length >= modifier.max_selections) {
				return prev;
			}

			return {
				...prev,
				[modifier.id]: [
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
		<div className="flex flex-col gap-4">
			<div>
				<h3 className="text-lg font-semibold">{product.name}</h3>
				<p className="text-sm text-zinc-500">{product.description}</p>
				<p className="text-sm font-medium text-zinc-700">
					{toDecimalCurrency(product.price)}
				</p>
			</div>

			<div className="flex flex-col gap-4 max-h-72 overflow-y-auto">
				{product.modifiers.map((modifier) => (
					<div key={modifier.id}>
						<div className="flex justify-between items-baseline">
							<span className="font-medium">{modifier.name}</span>
							<span className="text-xs text-zinc-400">
								{getSelectionHelpText(modifier)}
							</span>
						</div>
						<div className="mt-1 flex flex-col gap-1">
							{modifier.options.map((option) => {
								const isSelected = (selections[modifier.id] ?? []).some(
									(o) => o.id === option.id,
								);

								return (
									<label
										key={option.id}
										className={cn(
											'flex items-center justify-between gap-2 rounded-md px-2 py-1.5 cursor-pointer',
											isSelected ? 'bg-blue-50' : 'hover:bg-zinc-50',
										)}
									>
										<span className="flex items-center gap-2">
											<Checkbox
												checked={isSelected}
												onCheckedChange={() => toggleOption(modifier, option)}
											/>
											{option.name}
										</span>
										<span className="text-sm text-zinc-500">
											{toDecimalCurrency(option.price)}
										</span>
									</label>
								);
							})}
						</div>
					</div>
				))}
			</div>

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
	);
};
