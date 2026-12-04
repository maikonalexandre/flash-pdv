import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Plus, UtensilsCrossed, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { CommandService } from '@/api/command-service';
import { TableService } from '@/api/table-service';
import { Section } from '@/components/settings-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/workspace';
import {
	type SpotKind,
	useCreateSpotsMutation,
	useRemoveSpotMutation,
} from '@/hooks/api/useInventoryMutations';
import { useConfirmation } from '@/hooks/useConfirmation';
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/utils/api-error';

const MAX_BATCH = 300;

const COPY = {
	table: {
		one: 'mesa',
		One: 'Mesa',
		many: 'mesas',
		Many: 'Mesas',
		icon: UtensilsCrossed,
		queryKey: ['tables'],
		list: TableService.list,
	},
	command: {
		one: 'comanda',
		One: 'Comanda',
		many: 'comandas',
		Many: 'Comandas',
		icon: ClipboardList,
		queryKey: ['commands'],
		list: CommandService.list,
	},
} as const;

const toPositiveInt = (value: string) => {
	const n = Number.parseInt(value, 10);
	return Number.isFinite(n) && n > 0 ? n : null;
};

export const SpotsManager = ({ kind }: { kind: SpotKind }) => {
	const copy = COPY[kind];
	const { requestConfirmation } = useConfirmation();
	const [mode, setMode] = useState<'single' | 'batch'>('batch');
	const [single, setSingle] = useState('');
	const [from, setFrom] = useState('');
	const [to, setTo] = useState('');

	const spots = useQuery({ queryKey: [...copy.queryKey], queryFn: copy.list });
	const createMutation = useCreateSpotsMutation(kind);
	const removeMutation = useRemoveSpotMutation(kind);

	const sorted = [...(spots.data?.data ?? [])].sort(
		(a, b) => a.number - b.number,
	);
	const existing = new Set(sorted.map((s) => s.number));
	const nextFree = (sorted.at(-1)?.number ?? 0) + 1;

	// What the current form would create, minus numbers that already exist.
	let requested: number[] = [];
	let rangeError: string | null = null;
	if (mode === 'single') {
		const n = toPositiveInt(single);
		if (n) requested = [n];
	} else {
		const a = toPositiveInt(from);
		const b = toPositiveInt(to);
		if (a && b) {
			if (b < a) rangeError = 'O número final precisa ser maior que o inicial.';
			else if (b - a + 1 > MAX_BATCH)
				rangeError = `Crie no máximo ${MAX_BATCH} ${copy.many} por vez.`;
			else requested = Array.from({ length: b - a + 1 }, (_, i) => a + i);
		}
	}
	const toCreate = requested.filter((n) => !existing.has(n));
	const skipped = requested.length - toCreate.length;

	const submitLabel =
		toCreate.length === 1
			? `Criar ${copy.one} ${toCreate[0]}`
			: `Criar ${toCreate.length} ${copy.many}`;

	const handleCreate = (event: React.FormEvent) => {
		event.preventDefault();
		if (!toCreate.length) return;
		createMutation.mutate(toCreate, {
			onSuccess: () => {
				toast.success(
					toCreate.length === 1
						? `${copy.One} ${toCreate[0]} criada`
						: `${toCreate.length} ${copy.many} criadas`,
				);
				setSingle('');
				setFrom('');
				setTo('');
			},
			onError: (error) =>
				toast.error(`Não foi possível criar as ${copy.many}`, {
					description: getApiErrorMessage(error),
				}),
		});
	};

	const handleRemove = async (id: string, number: number) => {
		const action = await requestConfirmation({
			title: `Excluir a ${copy.one} ${number}?`,
			description: `Ela deixa de aparecer na tela de ${copy.many}.`,
			confirmLabel: 'Excluir',
			tone: 'danger',
		});
		if (action !== 'confirmed') return;
		removeMutation.mutate(id, {
			onSuccess: () => toast.success(`${copy.One} ${number} excluída`),
			onError: (error) =>
				toast.error(`Não foi possível excluir a ${copy.one} ${number}`, {
					description: getApiErrorMessage(error),
				}),
		});
	};

	return (
		<div className="grid grid-cols-[320px_1fr] items-start gap-5 2xl:grid-cols-[380px_1fr] 2xl:gap-6">
			<Section title={`Adicionar ${copy.many}`}>
				<form onSubmit={handleCreate} className="flex flex-col gap-4 p-5">
					<div className="grid grid-cols-2 rounded-lg bg-secondary p-1">
						{(
							[
								['batch', 'Em lote'],
								['single', 'Uma por vez'],
							] as const
						).map(([value, label]) => (
							<button
								key={value}
								type="button"
								aria-pressed={mode === value}
								onClick={() => setMode(value)}
								className={cn(
									'h-8 rounded-md text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40',
									mode === value
										? 'bg-white text-ink shadow-[0_1px_2px_rgb(24_34_30/0.12)]'
										: 'text-muted-foreground hover:text-ink',
								)}
							>
								{label}
							</button>
						))}
					</div>

					{mode === 'single' ? (
						<div className="flex flex-col gap-2">
							<Label htmlFor={`${kind}-single`}>Número</Label>
							<Input
								id={`${kind}-single`}
								type="number"
								min={1}
								inputMode="numeric"
								placeholder={String(nextFree)}
								value={single}
								onChange={(e) => setSingle(e.target.value)}
							/>
						</div>
					) : (
						<div className="grid grid-cols-2 gap-3">
							<div className="flex flex-col gap-2">
								<Label htmlFor={`${kind}-from`}>Do número</Label>
								<Input
									id={`${kind}-from`}
									type="number"
									min={1}
									inputMode="numeric"
									placeholder={String(nextFree)}
									value={from}
									onChange={(e) => setFrom(e.target.value)}
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor={`${kind}-to`}>Até o número</Label>
								<Input
									id={`${kind}-to`}
									type="number"
									min={1}
									inputMode="numeric"
									placeholder={String(nextFree + 9)}
									value={to}
									onChange={(e) => setTo(e.target.value)}
								/>
							</div>
						</div>
					)}

					{rangeError ? (
						<p className="text-[13px] text-destructive">{rangeError}</p>
					) : (
						requested.length > 0 && (
							<p className="text-[13px] leading-snug text-muted-foreground">
								{toCreate.length === 0
									? requested.length === 1
										? `A ${copy.one} ${requested[0]} já existe.`
										: `Todas essas ${copy.many} já existem.`
									: skipped > 0
										? `${skipped} ${skipped === 1 ? 'já existe e será ignorada' : 'já existem e serão ignoradas'}.`
										: `Nenhum desses números está em uso.`}
							</p>
						)
					)}

					<Button
						type="submit"
						disabled={!toCreate.length || createMutation.isPending}
					>
						<Plus />
						{toCreate.length ? submitLabel : `Criar ${copy.many}`}
					</Button>
				</form>
			</Section>

			<Section
				title={`${copy.Many} cadastradas`}
				description={
					sorted.length
						? `${sorted.length} no total. Toque no X para excluir.`
						: undefined
				}
			>
				{sorted.length ? (
					<ul className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2 p-5 2xl:grid-cols-[repeat(auto-fill,minmax(88px,1fr))] 2xl:gap-2.5">
						{sorted.map((spot) => (
							<li
								key={spot.id}
								className="group relative flex h-16 items-center justify-center rounded-lg border border-line bg-white 2xl:h-20"
							>
								<span className="figure text-xl font-bold">{spot.number}</span>
								<button
									type="button"
									aria-label={`Excluir ${copy.one} ${spot.number}`}
									disabled={removeMutation.isPending}
									onClick={() => handleRemove(spot.id, spot.number)}
									className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-md text-muted-foreground/70 outline-none transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-destructive/30"
								>
									<X size={13} />
								</button>
							</li>
						))}
					</ul>
				) : (
					<EmptyState
						icon={copy.icon}
						title={
							spots.isLoading ? 'Carregando…' : `Nenhuma ${copy.one} cadastrada`
						}
						description={
							spots.isLoading
								? undefined
								: `Crie as ${copy.many} em lote, por exemplo da 1 até a 20.`
						}
						className="py-16"
					/>
				)}
			</Section>
		</div>
	);
};
