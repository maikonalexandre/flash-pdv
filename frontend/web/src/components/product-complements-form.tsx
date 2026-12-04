import { Check } from 'lucide-react';
import { useState } from 'react';
import type { Modifier, Option, Product } from '@/_types/product';
import { Stepper } from '@/components/order-lines';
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
	if (modifier.max_selections === 1) return 'Escolha 1';
	if (modifier.min_selections > 0)
		return `Escolha de ${modifier.min_selections} a ${modifier.max_selections}`;
	return `Escolha até ${modifier.max_selections}`;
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

	const selectedOptions = Object.values(selections).flat();
	const unitTotal =
		product.price + selectedOptions.reduce((sum, o) => sum + o.price, 0);
	const missingRequired = product.modifiers.some(
		(modifier, groupIndex) =>
			(selections[groupIndex]?.length ?? 0) < modifier.min_selections,
	);

	const handleConfirm = () => {
		onConfirm({ amount, notes, options: selectedOptions });
	};

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col gap-4">
			<div className="shrink-0">
				<div className="flex items-baseline justify-between gap-4">
					<h3 className="text-lg font-semibold leading-snug">{product.name}</h3>
					<p className="tabular shrink-0 font-semibold">
						{toDecimalCurrency(product.price)}
					</p>
				</div>
				{product.description && (
					<p className="mt-1 text-sm text-muted-foreground">
						{product.description}
					</p>
				)}
			</div>

			<div className="scroll-thin -mr-4 -ml-1 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-4 pl-1">
				{product.modifiers.map((modifier, groupIndex) => {
					const single = modifier.max_selections === 1;
					const selectedCount = selections[groupIndex]?.length ?? 0;
					const pending = selectedCount < modifier.min_selections;

					return (
						<fieldset key={`modifier-${groupIndex}`}>
							<legend className="flex w-full items-baseline justify-between gap-2">
								<span className="font-semibold">{modifier.name}</span>
								<span
									className={cn(
										'text-xs font-medium',
										pending ? 'text-busy-ink' : 'text-muted-foreground',
									)}
								>
									{modifier.min_selections > 0 && 'Obrigatório, '}
									{getSelectionHelpText(modifier).toLowerCase()}
								</span>
							</legend>
							<div className="mt-2 flex flex-col overflow-hidden rounded-lg border border-line">
								{modifier.options.map((option) => {
									const isSelected = (selections[groupIndex] ?? []).some(
										(o) => o.id === option.id,
									);

									return (
										<button
											key={option.id}
											type="button"
											aria-pressed={isSelected}
											onClick={() => toggleOption(groupIndex, modifier, option)}
											className={cn(
												'flex min-h-11 items-center justify-between gap-3 border-b border-line px-3 text-left outline-none last:border-b-0 focus-visible:bg-accent',
												isSelected ? 'bg-[#f3f9f6]' : 'hover:bg-muted',
											)}
										>
											<span className="flex items-center gap-3">
												<span
													className={cn(
														'flex size-[18px] shrink-0 items-center justify-center border-2 transition-colors',
														single ? 'rounded-full' : 'rounded-[5px]',
														isSelected
															? 'border-primary bg-primary text-white'
															: 'border-[#bcc4b9] bg-white',
													)}
												>
													{isSelected &&
														(single ? (
															<span className="size-1.5 rounded-full bg-white" />
														) : (
															<Check size={12} strokeWidth={3} />
														))}
												</span>
												{option.name}
											</span>
											{option.price > 0 && (
												<span className="tabular text-sm text-muted-foreground">
													+ {toDecimalCurrency(option.price)}
												</span>
											)}
										</button>
									);
								})}
							</div>
						</fieldset>
					);
				})}

				<div>
					<label
						htmlFor="product-notes"
						className="text-[13px] font-medium text-muted-foreground"
					>
						Observações
					</label>
					<Textarea
						id="product-notes"
						className="mt-1.5"
						placeholder="Ex.: sem cebola, ponto da carne"
						value={notes}
						onChange={(e) => setNotes(e.target.value)}
					/>
				</div>
			</div>

			<div className="flex shrink-0 items-center gap-3 border-t border-line pt-4">
				<Stepper
					size="md"
					value={amount}
					label="quantidade"
					onDecrement={() => setAmount((a) => Math.max(1, a - 1))}
					onIncrement={() => setAmount((a) => a + 1)}
				/>
				<div className="flex-1" />
				<Button type="button" variant="outline" onClick={onCancel}>
					Voltar
				</Button>
				<Button
					type="button"
					className="min-w-44 justify-between"
					disabled={missingRequired}
					title={missingRequired ? 'Escolha as opções obrigatórias' : undefined}
					onClick={handleConfirm}
				>
					Adicionar
					<span className="tabular">
						{toDecimalCurrency(unitTotal * amount)}
					</span>
				</Button>
			</div>
		</div>
	);
};
