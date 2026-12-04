import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import {
	type Control,
	useFieldArray,
	useForm,
	useWatch,
} from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import type { Product } from '@/_types/product';
import type { CreateProductInput } from '@/api/product-service';
import { Button } from '@/components/ui/button';
import { CurrencyInput } from '@/components/ui/currency-input';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCategories } from '@/hooks/api/useCategories';
import {
	useCreateProductMutation,
	useUpdateProductMutation,
} from '@/hooks/api/useInventoryMutations';
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/utils/api-error';

const optionSchema = z.object({
	name: z.string().trim().min(1, 'Informe o nome'),
	price: z.number().int().min(1, 'Maior que zero'),
});

const groupSchema = z
	.object({
		name: z.string().trim().min(1, 'Informe o nome do grupo'),
		min: z.number().int().min(0, 'Mínimo 0'),
		max: z.number().int().min(1, 'Mínimo 1'),
		options: z.array(optionSchema).min(1, 'Adicione ao menos uma opção'),
	})
	.refine((g) => g.min <= g.max, {
		message: 'Não pode passar do máximo',
		path: ['min'],
	})
	.refine((g) => g.max <= g.options.length, {
		message: 'Maior que o número de opções',
		path: ['max'],
	});

const schema = z.object({
	name: z.string().trim().min(1, 'Informe o nome do produto'),
	description: z.string().trim().min(1, 'Descreva o produto'),
	price: z.number().int().min(1, 'Informe um preço maior que zero'),
	categoryIds: z.array(z.string()),
	groups: z.array(groupSchema),
});

type ProductFormValues = z.infer<typeof schema>;

const EMPTY: ProductFormValues = {
	name: '',
	description: '',
	price: 0,
	categoryIds: [],
	groups: [],
};

const toFormValues = (product: Product): ProductFormValues => ({
	name: product.name,
	description: product.description,
	price: product.price,
	categoryIds: product.category_ids ?? [],
	groups: (product.modifiers ?? []).map((m) => ({
		name: m.name,
		min: m.min_selections,
		max: m.max_selections,
		options: m.options.map((o) => ({ name: o.name, price: o.price })),
	})),
});

/** Plain-language reading of a group's min/max, shown under it. */
const describeRule = (min: number, max: number) => {
	if (!max) return '';
	if (min === 0)
		return max === 1
			? 'Opcional: o cliente pode escolher 1.'
			: `Opcional: o cliente pode escolher até ${max}.`;
	if (min === max) return `Obrigatório: o cliente escolhe exatamente ${min}.`;
	return `Obrigatório: o cliente escolhe de ${min} a ${max}.`;
};

const NumberField = ({
	value,
	onChange,
	...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange'> & {
	value: number;
	onChange: (value: number) => void;
}) => (
	<Input
		{...props}
		type="number"
		min={0}
		inputMode="numeric"
		className="tabular"
		value={Number.isFinite(value) ? value : ''}
		onChange={(e) => onChange(e.target.valueAsNumber)}
	/>
);

const GroupFields = ({
	control,
	index,
	onRemove,
}: {
	control: Control<ProductFormValues>;
	index: number;
	onRemove: () => void;
}) => {
	const options = useFieldArray({ control, name: `groups.${index}.options` });
	const min = useWatch({ control, name: `groups.${index}.min` });
	const max = useWatch({ control, name: `groups.${index}.max` });

	return (
		<div className="rounded-xl border border-line bg-muted p-4">
			<div className="grid grid-cols-[1fr_84px_84px_auto] items-start gap-3">
				<FormField
					control={control}
					name={`groups.${index}.name`}
					render={({ field }) => (
						<FormItem>
							<FormLabel>Nome do grupo</FormLabel>
							<FormControl>
								<Input placeholder="Ex.: Ponto da carne" {...field} />
							</FormControl>
							<FormMessage className="text-xs" />
						</FormItem>
					)}
				/>
				<FormField
					control={control}
					name={`groups.${index}.min`}
					render={({ field }) => (
						<FormItem>
							<FormLabel>Mínimo</FormLabel>
							<FormControl>
								<NumberField value={field.value} onChange={field.onChange} />
							</FormControl>
							<FormMessage className="text-xs" />
						</FormItem>
					)}
				/>
				<FormField
					control={control}
					name={`groups.${index}.max`}
					render={({ field }) => (
						<FormItem>
							<FormLabel>Máximo</FormLabel>
							<FormControl>
								<NumberField value={field.value} onChange={field.onChange} />
							</FormControl>
							<FormMessage className="text-xs" />
						</FormItem>
					)}
				/>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-label="Remover grupo"
					className="mt-[22px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
					onClick={onRemove}
				>
					<Trash2 />
				</Button>
			</div>

			<p className="mt-2 text-[13px] text-muted-foreground">
				{describeRule(min, max)}
			</p>

			<div className="mt-3 flex flex-col gap-2">
				{options.fields.map((option, optionIndex) => (
					<div
						key={option.id}
						className="grid grid-cols-[1fr_150px_auto] items-start gap-2"
					>
						<FormField
							control={control}
							name={`groups.${index}.options.${optionIndex}.name`}
							render={({ field }) => (
								<FormItem>
									<FormControl>
										<Input
											aria-label="Nome da opção"
											placeholder="Nome da opção"
											{...field}
										/>
									</FormControl>
									<FormMessage className="text-xs" />
								</FormItem>
							)}
						/>
						<FormField
							control={control}
							name={`groups.${index}.options.${optionIndex}.price`}
							render={({ field }) => (
								<FormItem>
									<FormControl>
										<CurrencyInput
											aria-label="Preço adicional"
											value={field.value}
											onChange={field.onChange}
										/>
									</FormControl>
									<FormMessage className="text-xs" />
								</FormItem>
							)}
						/>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							aria-label="Remover opção"
							className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
							disabled={options.fields.length === 1}
							onClick={() => options.remove(optionIndex)}
						>
							<X />
						</Button>
					</div>
				))}
				<Button
					type="button"
					variant="ghost"
					size="sm"
					className="self-start text-primary hover:text-primary"
					onClick={() => options.append({ name: '', price: 0 })}
				>
					<Plus />
					Adicionar opção
				</Button>
			</div>
		</div>
	);
};

/** Registers a new product, or edits `product` when one is given. */
export const ProductFormDialog = ({
	open,
	onOpenChange,
	product,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	product?: Product | null;
}) => {
	const editing = !!product;
	const categories = useCategories(open);
	const createMutation = useCreateProductMutation();
	const updateMutation = useUpdateProductMutation();
	const saving = createMutation.isPending || updateMutation.isPending;
	const form = useForm<ProductFormValues>({
		resolver: zodResolver(schema),
		defaultValues: EMPTY,
	});
	const groups = useFieldArray({ control: form.control, name: 'groups' });

	// Load the product being edited each time the dialog opens.
	useEffect(() => {
		if (open) form.reset(product ? toFormValues(product) : EMPTY);
	}, [open, product, form]);

	const handleOpenChange = (next: boolean) => {
		if (!next) form.reset(EMPTY);
		onOpenChange(next);
	};

	const onSubmit = (values: ProductFormValues) => {
		const input: CreateProductInput = {
			name: values.name.trim(),
			description: values.description.trim(),
			price: values.price,
			category_ids: values.categoryIds,
			modifiers: values.groups.map((g) => ({
				name: g.name.trim(),
				type: g.max === 1 ? 'UNICO' : 'MULTIPLO',
				min_selections: g.min,
				max_selections: g.max,
				options: g.options.map((o) => ({
					name: o.name.trim(),
					price: o.price,
				})),
			})),
		};

		if (product) {
			updateMutation.mutate(
				{ id: product.id, input },
				{
					onSuccess: () => {
						toast.success(`Produto “${input.name}” atualizado`);
						handleOpenChange(false);
					},
					onError: (error) =>
						toast.error('Não foi possível salvar o produto', {
							description: getApiErrorMessage(error),
						}),
				},
			);
			return;
		}

		createMutation.mutate(input, {
			onSuccess: () => {
				toast.success(`Produto “${input.name}” cadastrado`);
				handleOpenChange(false);
			},
			onError: (error) =>
				toast.error('Não foi possível cadastrar o produto', {
					description: getApiErrorMessage(error),
				}),
		});
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
				<DialogHeader className="shrink-0 border-b border-line px-6 pt-6 pb-4">
					<DialogTitle>
						{editing ? 'Editar produto' : 'Novo produto'}
					</DialogTitle>
					<DialogDescription>
						{editing
							? 'As mudanças valem para os próximos pedidos. Itens já lançados mantêm o nome e o preço de quando foram pedidos.'
							: 'Aparece no catálogo das telas de venda assim que for cadastrado.'}
					</DialogDescription>
				</DialogHeader>

				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						className="flex min-h-0 flex-1 flex-col"
					>
						<div className="scroll-thin flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
							<div className="grid grid-cols-[1fr_170px] gap-4">
								<FormField
									control={form.control}
									name="name"
									render={({ field }) => (
										<FormItem>
											<FormLabel>
												Nome<span className="text-destructive">*</span>
											</FormLabel>
											<FormControl>
												<Input
													autoFocus
													placeholder="Ex.: X-Burger artesanal"
													{...field}
												/>
											</FormControl>
											<FormMessage className="text-xs" />
										</FormItem>
									)}
								/>
								<FormField
									control={form.control}
									name="price"
									render={({ field }) => (
										<FormItem>
											<FormLabel>
												Preço<span className="text-destructive">*</span>
											</FormLabel>
											<FormControl>
												<CurrencyInput
													value={field.value}
													onChange={field.onChange}
												/>
											</FormControl>
											<FormMessage className="text-xs" />
										</FormItem>
									)}
								/>
							</div>

							<FormField
								control={form.control}
								name="description"
								render={({ field }) => (
									<FormItem>
										<FormLabel>
											Descrição<span className="text-destructive">*</span>
										</FormLabel>
										<FormControl>
											<Textarea
												placeholder="Ex.: Pão brioche, blend 160g, queijo e molho da casa"
												{...field}
											/>
										</FormControl>
										<FormMessage className="text-xs" />
									</FormItem>
								)}
							/>

							<FormField
								control={form.control}
								name="categoryIds"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Categorias</FormLabel>
										{categories.data?.data.length ? (
											<div className="flex flex-wrap gap-2">
												{categories.data.data.map((category) => {
													const selected = field.value.includes(category.id);
													return (
														<button
															key={category.id}
															type="button"
															aria-pressed={selected}
															onClick={() =>
																field.onChange(
																	selected
																		? field.value.filter(
																				(id) => id !== category.id,
																			)
																		: [...field.value, category.id],
																)
															}
															className={cn(
																'h-9 rounded-lg border px-3.5 text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40',
																selected
																	? 'border-primary bg-primary/10 text-primary'
																	: 'border-line bg-white text-ink hover:border-[#bcc4b9]',
															)}
														>
															{category.name}
														</button>
													);
												})}
											</div>
										) : (
											<p className="text-[13px] text-muted-foreground">
												Nenhuma categoria cadastrada. Crie na aba Categorias.
											</p>
										)}
									</FormItem>
								)}
							/>

							<div className="flex flex-col gap-3">
								<div>
									<p className="font-semibold">Grupos de opções</p>
									<p className="text-[13px] text-muted-foreground">
										Escolhas que o cliente faz ao pedir, como ponto da carne,
										adicionais ou sabores.
									</p>
								</div>
								{groups.fields.map((group, index) => (
									<GroupFields
										key={group.id}
										control={form.control}
										index={index}
										onRemove={() => groups.remove(index)}
									/>
								))}
								<Button
									type="button"
									variant="outline"
									className="self-start"
									onClick={() =>
										groups.append({
											name: '',
											min: 0,
											max: 1,
											options: [{ name: '', price: 0 }],
										})
									}
								>
									<Plus />
									Adicionar grupo
								</Button>
							</div>
						</div>

						<DialogFooter className="shrink-0 border-t border-line px-6 py-4">
							<Button
								type="button"
								variant="outline"
								onClick={() => handleOpenChange(false)}
							>
								Cancelar
							</Button>
							<Button type="submit" className="min-w-44" disabled={saving}>
								{editing ? 'Salvar alterações' : 'Cadastrar produto'}
							</Button>
						</DialogFooter>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
};
