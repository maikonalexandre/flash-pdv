import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Order } from '@/_types/order';
import { OrderService } from '@/api/order-service';
import { TableService } from '@/api/table-service';
import { OrderView } from '@/components/order-view';
import { queryClient } from '@/config/react-query';
import { useConfirmation } from '@/hooks/useConfirmation';
import { cn } from '@/lib/utils';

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
		queryKey: ['orders', { type: 'MESA', status: 'ABERTO' }],
		queryFn: async () => OrderService.list({ type: 'MESA', status: 'ABERTO' }),
		refetchInterval: 5000,
	});

	const tablesWithOpenOrders = tables.data?.data.map((table) => {
		const hasOpenOrder = orders.data?.data.some(
			(order) => order.table_number === table.number,
		);
		return {
			...table,
			hasOpenOrder,
		};
	});

	const filteredTables = tablesWithOpenOrders?.filter((t) =>
		t.number.toString().includes(searchTerm),
	);

	const handleTableClick = async (tableNumber: number) => {
		const selectedOrder = orders.data?.data.find(
			(order) => order.table_number === tableNumber,
		);

		if (!selectedOrder) {
			const action = await requestConfirmation({
				title: 'Pedido não encontrado!',
				description: `Deseja abrir um novo pedido para a mesa ${tableNumber}?`,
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
					toast.error(`Erro ao abrir pedido para a mesa ${tableNumber}`);
				}
			}

			return;
		}

		setSelectedOrder(selectedOrder || null);
	};

	return (
		<div className="h-full flex bg-neutral-50">
			<div className="w-1/2 p-4">
				<div className="bg-white w-full shadow rounded-lg p-4">
					<span className="text-sm flex items-center gap-1 text-zinc-400">
						<Search size={16} />
						<input
							placeholder="Numero da mesa..."
							className="bg-transparent border-none focus:outline-none text-sm font-medium w-full"
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</span>
				</div>
				<div className="mt-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 overflow-x-hidden overflow-y-scroll py-2">
					{filteredTables?.map((t) => {
						return (
							<div
								key={t.id}
								className={cn(
									'shadow rounded-lg px-4 py-2',
									selectedOrder?.table_number === t.number
										? 'bg-blue-100'
										: 'bg-white',
								)}
								onClick={() => handleTableClick(t.number)}
							>
								<div className="flex items-center gap-1">
									<div
										className={cn(
											'h-2 w-2 rounded-full',
											t.hasOpenOrder ? 'bg-orange-400' : 'bg-zinc-200',
										)}
									/>
									<p className="text-xs font-medium text-zinc-400">Mesa</p>
								</div>
								<p className="text-md font-semibold">{t.number}</p>
							</div>
						);
					})}
				</div>
			</div>
			<div className="w-1/2 p-4">
				{selectedOrder && (
					<OrderView order={selectedOrder} onOrderUpdated={setSelectedOrder} />
				)}
			</div>
		</div>
	);
};
