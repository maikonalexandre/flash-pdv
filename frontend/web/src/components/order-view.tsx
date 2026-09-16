import { memo, useState } from 'react';
import { AddProductModal } from '@/components/add-product-modal';
import { toDecimalCurrency } from '@/utils/currency';
import type { Order } from '@/_types/order';

type OrderViewProps = {
	order: Order;
	onOrderUpdated: (order: Order) => void;
};

export const OrderView = memo(({ order, onOrderUpdated }: OrderViewProps) => {
	const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);

	return (
		<div className="bg-white rounded-lg shadow-lg">
			<div className="p-4">
				<div className="bg-blue-100 px-6 py-4 rounded-lg shadow text-zinc-800">
					<div className="flex justify-between items-center">
						<span className="text-lg font-semibold">
							Mesa {order.table_number}
						</span>
						<span className="text-lg font-semibold">
							{toDecimalCurrency(order.total_price)}
						</span>
					</div>

					<div className="mt-2">
						<div className="flex justify-between items-center">
							<div className="flex gap-1">
								<span className="font-medium">Pedido:</span>
								<span className="text-zinc-600">
									{toDecimalCurrency(order.subtotal)}
								</span>
							</div>
							<div className="flex gap-1">
								<span className="font-medium">Desconto:</span>
								<span className="text-zinc-600">
									{toDecimalCurrency(order.discount)}
								</span>
							</div>
						</div>
						<div className="flex justify-between items-center">
							<div className="flex gap-1">
								<span className="font-medium">Tax. Serviço:</span>
								<span className="text-zinc-600">
									{toDecimalCurrency(order.service_tax)}
								</span>
							</div>
						</div>
					</div>
				</div>

				<div>
					<div className="flex px-2 mt-4 text-zinc-600 border-b border-zinc-100">
						<span className="w-4/6">Produto</span>
						<span className="w-1/6">Qtd.</span>
						<span className="w-1/6">Preço</span>
					</div>

					<div>
						{order.items?.map((item) => (
							<div key={item.id}>
								<div className="flex px-2 py-1 items-center justify-between text-zinc-600">
									<div className="w-4/6 flex gap-2 items-center">
										<span>{item.name}</span>
									</div>
									<span className="w-1/6">{item.amount}x</span>
									<span className="w-1/6">
										{(item.total_price / 100).toFixed(2).replace('.', ',')}
									</span>
								</div>
								{item?.options?.map((op) => {
									return (
										<div key={op.id} className="flex  text-sm text-zinc-400">
											<span className="px-4 w-4/6">- {op.name}</span>
											<span className="w-1/6">{item.amount}x</span>
											<span className="w-1/6">
												{(op.price / 100).toFixed(2).replace('.', ',')}
											</span>
										</div>
									);
								})}
							</div>
						))}
					</div>
				</div>

				<button
					type="button"
					onClick={() => setIsAddProductModalOpen(true)}
					className="bg-green-400 w-full text-white text-lg font-medium mt-6 px-4 py-2 rounded-lg shadow"
				>
					Adicionar item
				</button>
				<button
					type="button"
					className="bg-orange-400 w-full text-white text-lg font-medium mt-2 px-4 py-2 rounded-lg shadow"
				>
					Fechar pedido
				</button>
			</div>

			<AddProductModal
				open={isAddProductModalOpen}
				onOpenChange={setIsAddProductModalOpen}
				orderId={order.id}
				// table_number is optional on Order, but always set for Mesa orders (this view's only caller)
				tableNumber={order.table_number as number}
				onOrderUpdated={onOrderUpdated}
			/>
		</div>
	);
});
