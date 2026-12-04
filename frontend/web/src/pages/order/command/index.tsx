import { useQuery } from '@tanstack/react-query';
import { ClipboardList, SearchX } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Order } from '@/_types/order';
import { CommandService } from '@/api/command-service';
import { OrderService } from '@/api/order-service';
import { OrderView } from '@/components/order-view';
import {
	EmptyState,
	Legend,
	Panel,
	SearchField,
	SpotTile,
	Workspace,
} from '@/components/workspace';
import { queryClient } from '@/config/react-query';
import { useConfirmation } from '@/hooks/useConfirmation';

const ACTIVE_STATUSES = 'ABERTO,CONFIRMADO,EM_PREPARO,PRONTO';

export const Command = () => {
	const [searchTerm, setSearchTerm] = useState('');
	const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
	const { requestConfirmation } = useConfirmation();

	const commands = useQuery({
		queryKey: ['commands'],
		queryFn: CommandService.list,
		refetchInterval: 5000,
	});

	const orders = useQuery({
		queryKey: ['orders', { type: 'COMANDA', status: ACTIVE_STATUSES }],
		queryFn: async () =>
			OrderService.list({ type: 'COMANDA', status: ACTIVE_STATUSES }),
		refetchInterval: 5000,
	});

	const commandsWithOpenOrders = commands.data?.data.map((command) => {
		const openOrder = orders.data?.data.find(
			(order) => order.command_number === command.number,
		);
		return {
			...command,
			hasOpenOrder: !!openOrder,
			openOrderTotal: openOrder?.total_price,
		};
	});

	const filteredCommands = commandsWithOpenOrders?.filter((t) =>
		t.number.toString().includes(searchTerm),
	);

	const busyCount =
		commandsWithOpenOrders?.filter((t) => t.hasOpenOrder).length ?? 0;
	const freeCount = (commandsWithOpenOrders?.length ?? 0) - busyCount;

	const handleCommandClick = async (commandNumber: number) => {
		const selectedOrder = orders.data?.data.find(
			(order) => order.command_number === commandNumber,
		);

		if (!selectedOrder) {
			const action = await requestConfirmation({
				title: `Abrir a comanda ${commandNumber}?`,
				description:
					'A comanda está livre. Um novo pedido será aberto para ela.',
				confirmLabel: 'Abrir comanda',
			});

			if (action === 'confirmed') {
				try {
					await OrderService.createOrder({
						priority: 'NORMAL',
						type: 'COMANDA',
						service_tax: 0,
						command_number: commandNumber,
					});

					const newOrder =
						await OrderService.getOrderByCommandNumber(commandNumber);
					setSelectedOrder(newOrder.data[0]);

					queryClient.invalidateQueries({ queryKey: ['orders', 'commands'] });
				} catch (_error) {
					toast.error(`Não foi possível abrir a comanda ${commandNumber}`);
				}
			}

			return;
		}

		setSelectedOrder(selectedOrder || null);
	};

	// Typing the exact number and pressing Enter opens the command, so the
	// operator never has to leave the keyboard.
	const handleSearchKeyDown = (
		event: React.KeyboardEvent<HTMLInputElement>,
	) => {
		if (event.key !== 'Enter') return;
		const match = commandsWithOpenOrders?.find(
			(t) => t.number.toString() === searchTerm.trim(),
		);
		if (!match) return;
		setSearchTerm('');
		handleCommandClick(match.number);
	};

	return (
		<Workspace
			aside={
				selectedOrder ? (
					<OrderView order={selectedOrder} onOrderUpdated={setSelectedOrder} />
				) : (
					<Panel>
						<EmptyState
							icon={ClipboardList}
							title="Nenhuma comanda selecionada"
							description="Toque em uma comanda ou digite o número dela para ver o pedido."
						/>
					</Panel>
				)
			}
		>
			<SearchField
				autoFocus
				inputMode="numeric"
				placeholder="Número da comanda, Enter para abrir"
				value={searchTerm}
				onChange={(e) => setSearchTerm(e.target.value)}
				onKeyDown={handleSearchKeyDown}
			/>

			<div className="mt-5 mb-3 flex items-baseline justify-between">
				<h1 className="text-lg font-semibold tracking-tight">Comandas</h1>
				<Legend free={freeCount} busy={busyCount} />
			</div>

			<div className="scroll-thin -mx-1 grid min-h-0 flex-1 grid-cols-[repeat(auto-fill,minmax(96px,1fr))] content-start gap-2.5 2xl:grid-cols-[repeat(auto-fill,minmax(116px,1fr))] 2xl:gap-3 overflow-y-auto px-1 pt-1 pb-5">
				{filteredCommands?.map((t) => (
					<SpotTile
						key={t.id}
						number={t.number}
						busy={!!t.hasOpenOrder}
						total={t.openOrderTotal}
						selected={selectedOrder?.command_number === t.number}
						onClick={() => handleCommandClick(t.number)}
					/>
				))}
				{filteredCommands && filteredCommands.length === 0 && (
					<EmptyState
						icon={searchTerm ? SearchX : ClipboardList}
						title={
							searchTerm
								? `Nenhuma comanda com o número ${searchTerm}`
								: 'Nenhuma comanda cadastrada'
						}
						description={
							searchTerm
								? 'Confira o número digitado.'
								: 'As comandas cadastradas no sistema aparecem aqui.'
						}
						className="col-span-full py-16"
					/>
				)}
			</div>
		</Workspace>
	);
};
