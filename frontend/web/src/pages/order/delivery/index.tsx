import { useQuery } from '@tanstack/react-query';
import { Plus, SearchX, Truck } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Order } from '@/_types/order';
import { OrderService } from '@/api/order-service';
import type { DeliveryInfoFormValues } from '@/components/delivery-info-form';
import { DeliveryInfoForm } from '@/components/delivery-info-form';
import { OrderView } from '@/components/order-view';
import { Button } from '@/components/ui/button';
import {
	EmptyState,
	Panel,
	SearchField,
	Workspace,
} from '@/components/workspace';
import { queryClient } from '@/config/react-query';
import { cn } from '@/lib/utils';
import { formatDeliveryAddress } from '@/utils/address';
import { toDecimalCurrency } from '@/utils/currency';
import { ORDER_STATUS_STYLES } from '@/utils/order-status';
import { matchesSearch } from '@/utils/search';

const ACTIVE_STATUSES = 'ABERTO,CONFIRMADO,EM_PREPARO,PRONTO,SAIU_ENTREGA';

export const Delivery = () => {
	const [searchTerm, setSearchTerm] = useState('');
	const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
	const [isCreating, setIsCreating] = useState(false);

	const orders = useQuery({
		queryKey: ['orders', { type: 'DELIVERY', status: ACTIVE_STATUSES }],
		queryFn: async () =>
			OrderService.list({ type: 'DELIVERY', status: ACTIVE_STATUSES }),
		refetchInterval: 5000,
	});

	const filteredOrders = orders.data?.data.filter((order) =>
		matchesSearch(order.client_name ?? '', searchTerm),
	);

	const handleCreateOrder = async (values: DeliveryInfoFormValues) => {
		setIsCreating(true);

		try {
			const created = await OrderService.createOrder({
				type: 'DELIVERY',
				priority: 'NORMAL',
				service_tax: 0,
				client_name: values.clientName,
				client_phone: values.clientPhone,
				client_cpf: values.clientCpf || undefined,
				delivery_address_street: values.street,
				delivery_address_number: values.number,
				delivery_address_district: values.district,
				delivery_address_city: values.city || undefined,
				delivery_address_state: values.state || undefined,
				delivery_address_postal_code: values.postalCode || undefined,
				delivery_address_reference: values.reference || undefined,
			});

			if (created.data) {
				setSelectedOrder(created.data);
				queryClient.invalidateQueries({ queryKey: ['orders'] });
			}
		} catch (error) {
			console.error(error);
			toast.error('Não foi possível criar o pedido de entrega');
		} finally {
			setIsCreating(false);
		}
	};

	return (
		<Workspace
			aside={
				selectedOrder ? (
					<OrderView order={selectedOrder} onOrderUpdated={setSelectedOrder} />
				) : (
					<Panel>
						<header className="shrink-0 border-b border-line px-5 pt-5 pb-4">
							<h2 className="figure text-2xl font-bold leading-tight">
								Novo pedido
							</h2>
							<p className="mt-1 text-[13px] text-muted-foreground">
								Dados do cliente e endereço de entrega.
							</p>
						</header>
						<div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-4">
							<DeliveryInfoForm
								submitLabel="Criar pedido"
								isSubmitting={isCreating}
								onSubmit={handleCreateOrder}
								fullWidthSubmit
							/>
						</div>
					</Panel>
				)
			}
		>
			<SearchField
				placeholder="Buscar pelo nome do cliente"
				value={searchTerm}
				onChange={(e) => setSearchTerm(e.target.value)}
			/>

			<div className="mt-5 mb-3 flex items-center justify-between">
				<h1 className="text-lg font-semibold tracking-tight">
					Entregas em andamento
					{!!orders.data?.data.length && (
						<span className="tabular ml-2 font-normal text-muted-foreground">
							{orders.data.data.length}
						</span>
					)}
				</h1>
				<Button
					type="button"
					variant={selectedOrder ? 'outline' : 'ghost'}
					size="sm"
					disabled={!selectedOrder}
					onClick={() => setSelectedOrder(null)}
				>
					<Plus />
					Novo pedido
				</Button>
			</div>

			<ul className="scroll-thin -mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1 pt-1 pb-5">
				{filteredOrders?.length ? (
					filteredOrders.map((order) => {
						const isSelected = selectedOrder?.id === order.id;
						const status = ORDER_STATUS_STYLES[order.status];
						const address = formatDeliveryAddress(order);

						return (
							<li key={order.id} className="shrink-0">
								<button
									type="button"
									aria-pressed={isSelected}
									onClick={() =>
										setSelectedOrder((prev) =>
											prev?.id === order.id ? null : order,
										)
									}
									className={cn(
										'flex w-full items-center gap-4 rounded-xl border bg-white px-4 py-3 text-left outline-none transition-[border-color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-ring/40',
										isSelected
											? 'border-primary ring-2 ring-primary ring-offset-2 ring-offset-canvas'
											: 'border-line hover:border-[#bcc4b9]',
									)}
								>
									<span className="figure min-w-[4.75rem] shrink-0 text-lg font-bold text-muted-foreground">
										#{order.number}
									</span>
									<div className="min-w-0 flex-1">
										<p className="truncate font-semibold">
											{order.client_name || 'Cliente sem nome'}
										</p>
										<p className="truncate text-[13px] text-muted-foreground">
											{address || 'Endereço não informado'}
										</p>
									</div>
									<div className="flex shrink-0 flex-col items-end gap-1">
										<span className="tabular font-semibold">
											{toDecimalCurrency(order.total_price)}
										</span>
										<span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
											<span
												className={cn(
													'size-2 rounded-full',
													status?.dot ?? 'bg-zinc-300',
												)}
											/>
											{status?.label ?? order.status}
										</span>
									</div>
								</button>
							</li>
						);
					})
				) : (
					<EmptyState
						icon={searchTerm ? SearchX : Truck}
						title={
							searchTerm
								? `Nenhum cliente com “${searchTerm}”`
								: 'Nenhuma entrega em andamento'
						}
						description={
							searchTerm
								? 'Confira o nome digitado.'
								: 'Os pedidos criados no formulário ao lado aparecem aqui.'
						}
						className="py-16"
					/>
				)}
			</ul>
		</Workspace>
	);
};
