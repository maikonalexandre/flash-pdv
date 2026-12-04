import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import type { CatalogOption, OptionUsage } from '@/_types/option';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import {
	useCreateOptionMutation,
	useUpdateOptionMutation,
} from '@/hooks/api/useInventoryMutations';
import { useOptionCategories, useOptions } from '@/hooks/api/useOptions';
import { getApiErrorMessage } from '@/utils/api-error';

const schema = z.object({
	name: z.string().trim().min(1, 'Informe o nome da opção'),
	categoryId: z.string().min(1, 'Escolha a categoria'),
	price: z.number().int().min(0),
	groupIds: z.array(z.string()),
});

type OptionFormValues = z.infer<typeof schema>;

/** Groups (and their products) that already use options of a category: the
 * likely places for a new option of that category. */
const groupsUsingCategory = (options: CatalogOption[]) => {
	const groups = new Map<string, OptionUsage>();
	for (const option of options) {
		for (const usage of option.usage) groups.set(usage.group_id, usage);
	}
	return [...groups.values()].sort(
		(a, b) =>
			a.product_name.localeCompare(b.product_name, 'pt-BR') ||
			a.group_name.localeCompare(b.group_name, 'pt-BR'),
	);
};

const UsageRow = ({ usage }: { usage: OptionUsage }) => (
	<>
		<span className="font-medium">{usage.product_name}</span>
		<span className="text-muted-foreground"> · {usage.group_name}</span>
	</>
);

/**
 * Registers an option in the catalog, or edits `option`. When creating, it
 * can also add the option to product groups that use the same category.
 */
export const OptionFormDialog = ({
	open,
	onOpenChange,
	option,
	defaultCategoryId,
	withGroups = true,
	onCreated,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	option?: CatalogOption | null;
	defaultCategoryId?: string;
	/** Off when opened from a product, where the group is being built. */
	withGroups?: boolean;
	onCreated?: (option: CatalogOption) => void;
}) => {
	const navigate = useNavigate();
	const editing = !!option;
	const categories = useOptionCategories(open);
	const createMutation = useCreateOptionMutation();
	const updateMutation = useUpdateOptionMutation();
	const saving = createMutation.isPending || updateMutation.isPending;

	const form = useForm<OptionFormValues>({
		resolver: zodResolver(schema),
		defaultValues: { name: '', categoryId: '', price: 0, groupIds: [] },
	});

	useEffect(() => {
		if (!open) return;
		form.reset(
			option
				? {
						name: option.name,
						categoryId: option.category_id,
						price: option.price,
						groupIds: [],
					}
				: {
						name: '',
						categoryId: defaultCategoryId ?? '',
						price: 0,
						groupIds: [],
					},
		);
	}, [open, option, defaultCategoryId, form]);

	const categoryId = useWatch({ control: form.control, name: 'categoryId' });
	const showGroups = !editing && withGroups;
	const sameCategory = useOptions({
		categoryId,
		enabled: open && showGroups && !!categoryId,
	});
	const candidateGroups = groupsUsingCategory(sameCategory.data?.data ?? []);
	const categoryName = categories.data?.data.find(
		(c) => c.id === categoryId,
	)?.name;

	// A different category means different candidate groups.
	// biome-ignore lint/correctness/useExhaustiveDependencies: reset on category change only
	useEffect(() => {
		form.setValue('groupIds', []);
	}, [categoryId]);

	const onSubmit = (values: OptionFormValues) => {
		const input = {
			name: values.name.trim(),
			price: values.price,
			category_id: values.categoryId,
		};

		if (option) {
			updateMutation.mutate(
				{ id: option.id, input },
				{
					onSuccess: () => {
						toast.success(`Opção “${input.name}” atualizada`);
						onOpenChange(false);
					},
					onError: (error) =>
						toast.error('Não foi possível salvar a opção', {
							description: getApiErrorMessage(error),
						}),
				},
			);
			return;
		}

		createMutation.mutate(
			{ ...input, group_ids: values.groupIds },
			{
				onSuccess: (response) => {
					const groups = values.groupIds.length;
					toast.success(`Opção “${input.name}” cadastrada`, {
						description: groups
							? `Adicionada a ${groups} ${groups === 1 ? 'grupo' : 'grupos'}.`
							: undefined,
					});
					if (response.data) onCreated?.(response.data);
					onOpenChange(false);
				},
				onError: (error) =>
					toast.error('Não foi possível cadastrar a opção', {
						description: getApiErrorMessage(error),
					}),
			},
		);
	};

	const categoryList = categories.data?.data ?? [];
	const noCategories = categories.isSuccess && categoryList.length === 0;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-xl">
				<DialogHeader className="shrink-0 border-b border-line px-6 pt-6 pb-4">
					<DialogTitle>{editing ? 'Editar opção' : 'Nova opção'}</DialogTitle>
					<DialogDescription>
						{editing
							? 'O novo preço vale para todos os produtos que usam a opção. Pedidos já lançados não mudam.'
							: 'Cadastrada uma vez, a opção pode entrar nos grupos de vários produtos.'}
					</DialogDescription>
				</DialogHeader>

				{noCategories ? (
					<div className="flex flex-col items-start gap-3 px-6 py-6">
						<p className="text-sm text-muted-foreground">
							Toda opção precisa de uma categoria, como Bordas ou Adicionais.
							Crie uma categoria de opções primeiro.
						</p>
						<Button
							variant="outline"
							onClick={() => {
								onOpenChange(false);
								navigate('/dashboard/inventory?tab=categories&kind=option');
							}}
						>
							Criar categoria de opções
						</Button>
					</div>
				) : (
					<Form {...form}>
						<form
							onSubmit={form.handleSubmit(onSubmit)}
							className="flex min-h-0 flex-1 flex-col"
						>
							<div className="scroll-thin flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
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
													placeholder="Ex.: Borda de cheddar"
													{...field}
												/>
											</FormControl>
											<FormMessage className="text-xs" />
										</FormItem>
									)}
								/>

								<div className="grid grid-cols-[1fr_170px] items-start gap-4">
									<FormField
										control={form.control}
										name="categoryId"
										render={({ field }) => (
											<FormItem>
												<FormLabel>
													Categoria<span className="text-destructive">*</span>
												</FormLabel>
												<Select
													value={field.value}
													onValueChange={field.onChange}
												>
													<FormControl>
														<SelectTrigger className="w-full">
															<SelectValue placeholder="Escolha a categoria" />
														</SelectTrigger>
													</FormControl>
													<SelectContent>
														{categoryList.map((c) => (
															<SelectItem key={c.id} value={c.id}>
																{c.name}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
												<FormMessage className="text-xs" />
											</FormItem>
										)}
									/>
									<FormField
										control={form.control}
										name="price"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Preço adicional</FormLabel>
												<FormControl>
													<CurrencyInput
														value={field.value}
														onChange={field.onChange}
													/>
												</FormControl>
												<p className="text-xs text-muted-foreground">
													{field.value === 0
														? 'Grátis para o cliente'
														: 'Somado ao preço do produto'}
												</p>
											</FormItem>
										)}
									/>
								</div>

								{showGroups && categoryId && (
									<FormField
										control={form.control}
										name="groupIds"
										render={({ field }) => (
											<FormItem className="gap-3">
												<div className="flex items-end justify-between gap-3">
													<div>
														<p className="font-semibold">
															Adicionar a grupos de produtos
														</p>
														<p className="text-[13px] text-muted-foreground">
															{candidateGroups.length
																? `Grupos que já usam opções de ${categoryName}. A opção entra no fim de cada um.`
																: `Nenhum produto usa opções de ${categoryName ?? 'esta categoria'} ainda.`}
														</p>
													</div>
													{candidateGroups.length > 1 && (
														<Button
															type="button"
															variant="ghost"
															size="sm"
															className="shrink-0 text-primary hover:text-primary"
															onClick={() =>
																field.onChange(
																	field.value.length === candidateGroups.length
																		? []
																		: candidateGroups.map((g) => g.group_id),
																)
															}
														>
															{field.value.length === candidateGroups.length
																? 'Desmarcar todos'
																: 'Marcar todos'}
														</Button>
													)}
												</div>
												{candidateGroups.length > 0 && (
													<ul className="scroll-thin max-h-56 divide-y divide-line overflow-y-auto rounded-lg border border-line">
														{candidateGroups.map((group) => {
															const checked = field.value.includes(
																group.group_id,
															);
															return (
																<li key={group.group_id}>
																	<label
																		htmlFor={`group-${group.group_id}`}
																		className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 text-sm hover:bg-muted"
																	>
																		<Checkbox
																			id={`group-${group.group_id}`}
																			checked={checked}
																			onCheckedChange={(next) =>
																				field.onChange(
																					next
																						? [...field.value, group.group_id]
																						: field.value.filter(
																								(id) => id !== group.group_id,
																							),
																				)
																			}
																		/>
																		<span className="min-w-0 truncate">
																			<UsageRow usage={group} />
																		</span>
																	</label>
																</li>
															);
														})}
													</ul>
												)}
											</FormItem>
										)}
									/>
								)}

								{option && option.usage.length > 0 && (
									<div className="flex flex-col gap-2">
										<p className="font-semibold">
											Usada em {option.usage.length}{' '}
											{option.usage.length === 1 ? 'grupo' : 'grupos'}
										</p>
										<ul className="scroll-thin max-h-48 divide-y divide-line overflow-y-auto rounded-lg border border-line text-sm">
											{option.usage.map((usage) => (
												<li key={usage.group_id} className="px-3.5 py-2.5">
													<UsageRow usage={usage} />
												</li>
											))}
										</ul>
									</div>
								)}
							</div>

							<DialogFooter className="shrink-0 border-t border-line px-6 py-4">
								<Button
									type="button"
									variant="outline"
									onClick={() => onOpenChange(false)}
								>
									Cancelar
								</Button>
								<Button type="submit" className="min-w-40" disabled={saving}>
									{editing ? 'Salvar alterações' : 'Cadastrar opção'}
								</Button>
							</DialogFooter>
						</form>
					</Form>
				)}
			</DialogContent>
		</Dialog>
	);
};
