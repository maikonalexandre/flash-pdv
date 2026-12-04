import { useQuery } from '@tanstack/react-query';
import { SearchX, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Order } from '@/_types/order';
import { OrderService } from '@/api/order-service';
import { TableService } from '@/api/table-service';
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

export const Table = () => {
	const [searchTerm, setSearchTerm] = useState('');
	const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
	const { requestConfirmation } = useConfirmation();

	const tables = useQuery({
		queryKey: ['tables'],
		queryFn: TableService.list,
		refetchInterval: 5000,
	});

	const orders = useQuery({
		queryKey: ['orders', { type: 'MESA', status: ACTIVE_STATUSES }],
		queryFn: async () =>
			OrderService.list({ type: 'MESA', status: ACTIVE_STATUSES }),
		refetchInterval: 5000,
	});

	const tablesWithOpenOrders = tables.data?.data.map((table) => {
		const openOrder = orders.data?.data.find(
			(order) => order.table_number === table.number,
		);
		return {
			...table,
			hasOpenOrder: !!openOrder,
			openOrderTotal: openOrder?.total_price,
		};
	});

	const filteredTables = tablesWithOpenOrders?.filter((t) =>
		t.number.toString().includes(searchTerm),
	);

	const busyCount =
		tablesWithOpenOrders?.filter((t) => t.hasOpenOrder).length ?? 0;
	const freeCount = (tablesWithOpenOrders?.length ?? 0) - busyCount;

	const handleTableClick = async (tableNumber: number) => {
		const selectedOrder = orders.data?.data.find(
			(order) => order.table_number === tableNumber,
		);

		if (!selectedOrder) {
			const action = await requestConfirmation({
				title: `Abrir a mesa ${tableNumber}?`,
				description: 'A mesa está livre. Um novo pedido será aberto para ela.',
				confirmLabel: 'Abrir mesa',
			});

			if (action === 'confirmed') {
				try {
					await OrderService.createOrder({
						priority: 'NORMAL',
						type: 'MESA',
						service_tax: 0,
						table_number: tableNumber,
					});

					const newOrder =
						await OrderService.getOrderByTableNumber(tableNumber);
					setSelectedOrder(newOrder.data[0]);

					queryClient.invalidateQueries({ queryKey: ['orders', 'tables'] });
				} catch (_error) {
					toast.error(`Não foi possível abrir a mesa ${tableNumber}`);
				}
			}

			return;
		}

		setSelectedOrder(selectedOrder || null);
	};

	// Typing the exact number and pressing Enter opens the table, so the
	// operator never has to leave the keyboard.
	const handleSearchKeyDown = (
		event: React.KeyboardEvent<HTMLInputElement>,
	) => {
		if (event.key !== 'Enter') return;
		const match = tablesWithOpenOrders?.find(
			(t) => t.number.toString() === searchTerm.trim(),
		);
		if (!match) return;
		setSearchTerm('');
		handleTableClick(match.number);
	};

	return (
		<Workspace
			aside={
				selectedOrder ? (
					<OrderView order={selectedOrder} onOrderUpdated={setSelectedOrder} />
				) : (
					<Panel>
						<EmptyState
							icon={UtensilsCrossed}
							title="Nenhuma mesa selecionada"
							description="Toque em uma mesa ou digite o número dela para ver o pedido."
						/>
					</Panel>
				)
			}
		>
			<SearchField
				autoFocus
				inputMode="numeric"
				placeholder="Número da mesa, Enter para abrir"
				value={searchTerm}
				onChange={(e) => setSearchTerm(e.target.value)}
				onKeyDown={handleSearchKeyDown}
			/>

			<div className="mt-5 mb-3 flex items-baseline justify-between">
				<h1 className="text-lg font-semibold tracking-tight">Mesas</h1>
				<Legend free={freeCount} busy={busyCount} />
			</div>

			<div className="scroll-thin -mx-1 grid min-h-0 flex-1 grid-cols-[repeat(auto-fill,minmax(96px,1fr))] content-start gap-2.5 2xl:grid-cols-[repeat(auto-fill,minmax(116px,1fr))] 2xl:gap-3 overflow-y-auto px-1 pt-1 pb-5">
				{filteredTables?.map((t) => (
					<SpotTile
						key={t.id}
						number={t.number}
						busy={!!t.hasOpenOrder}
						total={t.openOrderTotal}
						selected={selectedOrder?.table_number === t.number}
						onClick={() => handleTableClick(t.number)}
					/>
				))}
				{filteredTables && filteredTables.length === 0 && (
					<EmptyState
						icon={searchTerm ? SearchX : UtensilsCrossed}
						title={
							searchTerm
								? `Nenhuma mesa com o número ${searchTerm}`
								: 'Nenhuma mesa cadastrada'
						}
						description={
							searchTerm
								? 'Confira o número digitado.'
								: 'As mesas cadastradas no sistema aparecem aqui.'
						}
						className="col-span-full py-16"
					/>
				)}
			</div>
		</Workspace>
	);
};
