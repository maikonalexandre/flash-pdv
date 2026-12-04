import { Plus, Tags, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Section } from '@/components/settings-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/workspace';
import { useCategories } from '@/hooks/api/useCategories';
import {
	useCreateCategoryMutation,
	useRemoveCategoryMutation,
} from '@/hooks/api/useInventoryMutations';
import { useConfirmation } from '@/hooks/useConfirmation';
import { getApiErrorMessage } from '@/utils/api-error';

export const CategoriesManager = () => {
	const { requestConfirmation } = useConfirmation();
	const [name, setName] = useState('');
	const [description, setDescription] = useState('');

	const categories = useCategories(true);
	const createMutation = useCreateCategoryMutation();
	const removeMutation = useRemoveCategoryMutation();

	const list = [...(categories.data?.data ?? [])].sort((a, b) =>
		a.name.localeCompare(b.name, 'pt-BR'),
	);

	const handleCreate = (event: React.FormEvent) => {
		event.preventDefault();
		const trimmed = name.trim();
		if (!trimmed) return;
		createMutation.mutate(
			{ name: trimmed, description: description.trim() || undefined },
			{
				onSuccess: () => {
					toast.success(`Categoria “${trimmed}” criada`);
					setName('');
					setDescription('');
				},
				onError: (error) =>
					toast.error('Não foi possível criar a categoria', {
						description: getApiErrorMessage(error),
					}),
			},
		);
	};

	const handleRemove = async (id: string, categoryName: string) => {
		const action = await requestConfirmation({
			title: `Excluir a categoria “${categoryName}”?`,
			description:
				'Os produtos continuam cadastrados, mas deixam de aparecer neste filtro.',
			confirmLabel: 'Excluir',
			tone: 'danger',
		});
		if (action !== 'confirmed') return;
		removeMutation.mutate(id, {
			onSuccess: () => toast.success(`Categoria “${categoryName}” excluída`),
			onError: (error) =>
				toast.error('Não foi possível excluir a categoria', {
					description: getApiErrorMessage(error),
				}),
		});
	};

	return (
		<div className="grid grid-cols-[320px_1fr] items-start gap-5 2xl:grid-cols-[380px_1fr] 2xl:gap-6">
			<Section title="Nova categoria">
				<form onSubmit={handleCreate} className="flex flex-col gap-4 p-5">
					<div className="flex flex-col gap-2">
						<Label htmlFor="category-name">
							Nome<span className="text-destructive">*</span>
						</Label>
						<Input
							id="category-name"
							placeholder="Ex.: Bebidas"
							value={name}
							onChange={(e) => setName(e.target.value)}
						/>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="category-description">Descrição</Label>
						<Input
							id="category-description"
							placeholder="Opcional"
							value={description}
							onChange={(e) => setDescription(e.target.value)}
						/>
					</div>
					<Button
						type="submit"
						disabled={!name.trim() || createMutation.isPending}
					>
						<Plus />
						Criar categoria
					</Button>
				</form>
			</Section>

			<Section
				title="Categorias cadastradas"
				description={
					list.length
						? 'Organizam o catálogo nas telas de venda e nas estatísticas.'
						: undefined
				}
			>
				{list.length ? (
					<ul className="divide-y divide-line">
						{list.map((category) => (
							<li
								key={category.id}
								className="flex items-center gap-4 px-5 py-3"
							>
								<div className="min-w-0 flex-1">
									<p className="font-medium">{category.name}</p>
									{category.description && (
										<p className="truncate text-[13px] text-muted-foreground">
											{category.description}
										</p>
									)}
								</div>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={`Excluir ${category.name}`}
									className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
									disabled={removeMutation.isPending}
									onClick={() => handleRemove(category.id, category.name)}
								>
									<Trash2 />
								</Button>
							</li>
						))}
					</ul>
				) : (
					<EmptyState
						icon={Tags}
						title={
							categories.isLoading ? 'Carregando…' : 'Nenhuma categoria ainda'
						}
						description={
							categories.isLoading
								? undefined
								: 'Crie categorias como Lanches e Bebidas para organizar o catálogo.'
						}
						className="py-16"
					/>
				)}
			</Section>
		</div>
	);
};
