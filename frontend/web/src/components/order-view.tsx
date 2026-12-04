import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Ban, ClipboardList, MapPin, Pencil, Plus } from 'lucide-react';
import { memo, useState } from 'react';
import { toast } from 'sonner';
import type { Order } from '@/_types/order';
import { OrderService } from '@/api/order-service';
import { AddProductModal } from '@/components/add-product-modal';
import { CloseOrderDialog } from '@/components/close-order-dialog';
import type { DeliveryInfoFormValues } from '@/components/delivery-info-form';
import { DeliveryInfoForm } from '@/components/delivery-info-form';
import { OrderLine, SummaryRow } from '@/components/order-lines';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState, Panel } from '@/components/workspace';
import { useCancelOrderMutation } from '@/hooks/api/useCancelOrderMutation';
import { useCloseOrderMutation } from '@/hooks/api/useCloseOrderMutation';
import { useRemoveOrderItemMutation } from '@/hooks/api/useRemoveOrderItemMutation';
import { useUpdateDeliveryInfoMutation } from '@/hooks/api/useUpdateDeliveryInfoMutation';
import { useConfirmation } from '@/hooks/useConfirmation';
import { cn } from '@/lib/utils';
import { formatDeliveryAddress } from '@/utils/address';
import { toDecimalCurrency } from '@/utils/currency';
import { ORDER_STATUS_STYLES } from '@/utils/order-status';

type OrderViewProps = {
	order: Order;
	onOrderUpdated: (order: Order) => void;
};

const isOrderClosed = (status: string) =>
	status === 'FINALIZADO' || status === 'CANCELADO';

const orderTitle = (order: Order) => {
	if (order.type === 'COMANDA') return `Comanda ${order.command_number}`;
	if (order.type === 'MESA') return `Mesa ${order.table_number}`;
	return `Pedido #${order.number}`;
};

const openedAt = (createdAt: string) => {
	const date = new Date(createdAt);
	return Number.isNaN(date.getTime()) ? null : format(date, 'HH:mm');
};

export const OrderView = memo(({ order, onOrderUpdated }: OrderViewProps) => {
	const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
	const [isEditDeliveryOpen, setIsEditDeliveryOpen] = useState(false);
	const [isCloseOrderOpen, setIsCloseOrderOpen] = useState(false);
	const queryClient = useQueryClient();
	const { requestConfirmation } = useConfirmation();
	const removeItemMutation = useRemoveOrderItemMutation();
	const updateDeliveryInfoMutation = useUpdateDeliveryInfoMutation();
	const closeOrderMutation = useCloseOrderMutation();
	const cancelOrderMutation = useCancelOrderMutation();

	const closed = isOrderClosed(order.status);

	const refreshOrder = async () => {
		queryClient.invalidateQueries({ queryKey: ['orders'] });

		try {
			const updatedOrder = await OrderService.getOpenOrder(order);
			if (updatedOrder.data) {
				onOrderUpdated(updatedOrder.data);
			}
		} catch (error) {
			console.error('Failed to refresh order', error);
		}
	};

	const handleRemoveItem = async (itemId: string, itemName: string) => {
		const action = await requestConfirmation({
			title: 'Remover item?',
			description: `“${itemName}” sai do pedido de ${orderTitle(order)}.`,
			confirmLabel: 'Remover',
			tone: 'danger',
		});

		if (action !== 'confirmed') return;

		removeItemMutation.mutate(
			{ orderId: order.id, itemId },
			{
				onSuccess: refreshOrder,
				onError: (error) => {
					console.error(error);
					toast.error('Erro ao remover item do pedido');
				},
			},
		);
	};

	const handleUpdateDeliveryInfo = (values: DeliveryInfoFormValues) => {
		updateDeliveryInfoMutation.mutate(
			{
				orderId: order.id,
				input: {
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
				},
			},
			{
				onSuccess: () => {
					toast.success('Informações de entrega atualizadas!');
					setIsEditDeliveryOpen(false);
					refreshOrder();
				},
				onError: (error) => {
					console.error(error);
					toast.error('Erro ao atualizar informações de entrega');
				},
			},
		);
	};

	const handleCloseOrder = (
		payments: {
			method: 'DINHEIRO' | 'CARTAO_CREDITO' | 'CARTAO_DEBITO' | 'PIX';
			amount: number;
			amountReceived?: number;
		}[],
	) => {
		closeOrderMutation.mutate(
			{
				orderId: order.id,
				input: {
					payments: payments.map((p) => ({
						method: p.method,
						amount: p.amount,
						amount_received: p.amountReceived,
					})),
				},
			},
			{
				onSuccess: (response) => {
					toast.success('Conta fechada');
					setIsCloseOrderOpen(false);
					queryClient.invalidateQueries({ queryKey: ['orders'] });
					if (response.data) {
						onOrderUpdated(response.data);
					}
				},
				onError: (error) => {
					console.error(error);
					toast.error('Não foi possível fechar a conta');
				},
			},
		);
	};

	const handleCancelOrder = async () => {
		const action = await requestConfirmation({
			title: `Cancelar o pedido de ${orderTitle(order)}?`,
			description:
				'Os itens lançados são descartados. Essa ação não pode ser desfeita.',
			confirmLabel: 'Cancelar pedido',
			tone: 'danger',
		});

		if (action !== 'confirmed') return;

		cancelOrderMutation.mutate(order.id, {
			onSuccess: () => {
				toast.success('Pedido cancelado');
				queryClient.invalidateQueries({ queryKey: ['orders'] });
				refreshOrder();
			},
			onError: (error) => {
				console.error(error);
				toast.error('Erro ao cancelar pedido');
			},
		});
	};

	const status = ORDER_STATUS_STYLES[order.status];
	const openedTime = openedAt(order.created_at);

	return (
		<Panel>
			<header className="shrink-0 border-b border-line px-5 pt-5 pb-4">
				<div className="flex items-start justify-between gap-3">
					<h2 className="figure min-w-0 truncate text-2xl font-bold leading-tight">
						{orderTitle(order)}
					</h2>
					<div className="shrink-0 pt-1 text-right text-[13px] text-muted-foreground">
						{order.type !== 'DELIVERY' && <p>Pedido #{order.number}</p>}
						{openedTime && <p>Aberto às {openedTime}</p>}
					</div>
				</div>

				{order.type === 'DELIVERY' && (
					<div className="mt-3 flex flex-col gap-2">
						<div className="flex items-center gap-2">
							<p className="min-w-0 truncate font-medium">
								{order.client_name || 'Cliente sem nome'}
							</p>
							<Badge
								className={cn(
									'shrink-0',
									status?.badge ?? 'bg-secondary text-muted-foreground',
								)}
							>
								{status?.label ?? order.status}
							</Badge>
						</div>
						<div className="flex items-start gap-2 text-[13px] text-muted-foreground">
							<MapPin size={14} className="mt-0.5 shrink-0" />
							<span className="min-w-0 flex-1 leading-snug">
								{formatDeliveryAddress(order) || 'Endereço não informado'}
							</span>
							{!closed && (
								<Button
									type="button"
									variant="ghost"
									size="xs"
									className="-my-1 shrink-0 text-primary hover:text-primary"
									onClick={() => setIsEditDeliveryOpen(true)}
								>
									<Pencil />
									Editar
								</Button>
							)}
						</div>
					</div>
				)}
			</header>

			{order.items?.length ? (
				<ul className="scroll-thin min-h-0 flex-1 divide-y divide-line overflow-y-auto px-5">
					{order.items.map((item) => (
						<OrderLine
							key={item.id}
							amount={item.amount}
							name={item.name}
							total={item.total_price}
							options={item.options}
							notes={item.notes}
							removeDisabled={removeItemMutation.isPending}
							onRemove={
								closed ? undefined : () => handleRemoveItem(item.id, item.name)
							}
						/>
					))}
				</ul>
			) : (
				<EmptyState
					icon={ClipboardList}
					title="Pedido sem itens"
					description={
						closed ? undefined : 'Use “Adicionar item” para lançar o primeiro.'
					}
				/>
			)}

			<footer className="shrink-0 border-t border-line bg-muted px-5 pt-4 pb-5">
				<div className="flex flex-col gap-1">
					<SummaryRow
						label="Subtotal"
						value={toDecimalCurrency(order.subtotal)}
					/>
					{order.discount > 0 && (
						<SummaryRow
							label="Desconto"
							value={`− ${toDecimalCurrency(order.discount)}`}
						/>
					)}
					{order.service_tax > 0 && (
						<SummaryRow
							label="Taxa de serviço"
							value={toDecimalCurrency(order.service_tax)}
						/>
					)}
					{!!order.delivery_tax && order.delivery_tax > 0 && (
						<SummaryRow
							label="Taxa de entrega"
							value={toDecimalCurrency(order.delivery_tax)}
						/>
					)}
					<div className="mt-1.5 flex items-baseline justify-between">
						<span className="font-semibold">Total</span>
						<span className="figure text-[28px] font-bold leading-none">
							{toDecimalCurrency(order.total_price)}
						</span>
					</div>
				</div>

				{closed ? (
					<p
						className={cn(
							'mt-4 rounded-lg px-3 py-3 text-center text-sm font-medium',
							order.status === 'FINALIZADO'
								? 'bg-primary/10 text-primary'
								: 'bg-destructive/10 text-destructive',
						)}
					>
						{order.status === 'FINALIZADO'
							? 'Conta fechada'
							: 'Pedido cancelado'}
					</p>
				) : (
					<div className="mt-4 flex flex-col gap-2">
						<div className="flex gap-2">
							<Button
								type="button"
								variant="outline"
								size="lg"
								className="flex-1"
								onClick={() => setIsAddProductModalOpen(true)}
							>
								<Plus />
								Adicionar item
							</Button>
							<Button
								type="button"
								variant="ghost-danger"
								size="lg"
								className="px-4"
								disabled={cancelOrderMutation.isPending}
								onClick={handleCancelOrder}
							>
								<Ban />
								Cancelar pedido
							</Button>
						</div>
						<Button
							type="button"
							size="lg"
							className="w-full justify-between"
							disabled={!order.items?.length}
							onClick={() => setIsCloseOrderOpen(true)}
						>
							Fechar conta
							<span className="tabular">
								{toDecimalCurrency(order.total_price)}
							</span>
						</Button>
					</div>
				)}
			</footer>

			<AddProductModal
				open={isAddProductModalOpen}
				onOpenChange={setIsAddProductModalOpen}
				order={order}
				onOrderUpdated={onOrderUpdated}
			/>

			<CloseOrderDialog
				open={isCloseOrderOpen}
				onOpenChange={setIsCloseOrderOpen}
				order={order}
				isSubmitting={closeOrderMutation.isPending}
				onSubmit={handleCloseOrder}
			/>

			{order.type === 'DELIVERY' && (
				<Dialog open={isEditDeliveryOpen} onOpenChange={setIsEditDeliveryOpen}>
					<DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
						<DialogHeader>
							<DialogTitle>Editar entrega</DialogTitle>
							<DialogDescription>
								Atualize os dados do cliente e o endereço de entrega.
							</DialogDescription>
						</DialogHeader>
						<DeliveryInfoForm
							submitLabel="Salvar"
							isSubmitting={updateDeliveryInfoMutation.isPending}
							onCancel={() => setIsEditDeliveryOpen(false)}
							onSubmit={handleUpdateDeliveryInfo}
							defaultValues={{
								clientName: order.client_name ?? '',
								clientPhone: order.client_phone ?? '',
								clientCpf: order.client_cpf ?? '',
								street: order.delivery_address_street ?? '',
								number: order.delivery_address_number ?? '',
								district: order.delivery_address_district ?? '',
								city: order.delivery_address_city ?? '',
								state: order.delivery_address_state ?? '',
								postalCode: order.delivery_address_postal_code ?? '',
								reference: order.delivery_address_reference ?? '',
							}}
						/>
					</DialogContent>
				</Dialog>
			)}
		</Panel>
	);
});
