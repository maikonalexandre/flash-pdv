import { ClipboardList, Receipt, ShoppingCart } from "lucide-react";
import { memo, useState } from "react";
import { AddProductModal } from "@/components/add-product-modal";
import { Button } from "@/components/ui/button";
import { toDecimalCurrency } from "@/utils/currency";
import type { Order } from "@/_types/order";

type OrderViewProps = {
  order: Order;
  onOrderUpdated: (order: Order) => void;
};

export const OrderView = memo(({ order, onOrderUpdated }: OrderViewProps) => {
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);

  return (
    <div className="bg-white rounded-xl shadow-lg h-[95%] min-w-0 flex flex-col">
      <div className="p-4 flex flex-col flex-1 min-h-0 min-w-0">
        <div className="shrink-0 min-w-0 pb-6 border-b border-zinc-100">
          <div className="flex justify-between items-baseline gap-2 min-w-0">
            <span className="text-lg font-semibold text-zinc-800 truncate">
              Mesa {order.table_number}
            </span>
            <span className="text-lg font-semibold text-zinc-800 shrink-0">
              {toDecimalCurrency(order.total_price)}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-zinc-500">
            <span>Subtotal {toDecimalCurrency(order.subtotal)}</span>
            <span>Desconto {toDecimalCurrency(order.discount)}</span>
            <span>Taxa de serviço {toDecimalCurrency(order.service_tax)}</span>
          </div>
        </div>

        <div className="mt-2 flex-1 min-h-0 min-w-0 flex flex-col">
          <p className="flex items-center gap-2 font-medium mb-4 shrink-0">
            <ClipboardList size={16} className="text-zinc-500" />
            Itens do pedido
          </p>

          {order.items?.length ? (
            <div className="flex-1 min-h-0 overflow-y-auto -mx-1 px-1">
              <div className="flex px-2 text-xs font-medium text-zinc-400 uppercase tracking-wide border-b border-zinc-100 pb-1.5">
                <span className="w-4/6">Produto</span>
                <span className="w-1/6 text-center">Qtd.</span>
                <span className="w-1/6 text-right">Preço</span>
              </div>

              <div className="divide-y divide-zinc-50">
                {order.items.map((item) => (
                  <div key={item.id} className="py-2">
                    <div className="flex px-2 items-center justify-between text-zinc-700">
                      <span className="w-4/6 font-medium truncate">
                        {item.name}
                      </span>
                      <span className="w-1/6 text-center text-zinc-500">
                        {item.amount}x
                      </span>
                      <span className="w-1/6 text-right font-medium">
                        {toDecimalCurrency(item.total_price)}
                      </span>
                    </div>
                    {item.options?.map((op) => (
                      <div
                        key={op.id}
                        className="flex px-2 text-xs text-zinc-400"
                      >
                        <span className="w-4/6 pl-4">- {op.name}</span>
                        <span className="w-1/6 text-center">
                          {item.amount}x
                        </span>
                        <span className="w-1/6 text-right">
                          {toDecimalCurrency(op.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-1 text-zinc-300">
              <ClipboardList size={28} />
              <p className="text-sm text-zinc-400">
                Nenhum item adicionado ainda
              </p>
            </div>
          )}
        </div>

        <div className="shrink-0">
          <Button
            type="button"
            className="w-full mt-4 gap-2"
            onClick={() => setIsAddProductModalOpen(true)}
          >
            <ShoppingCart size={16} />
            Adicionar item
          </Button>
          <Button type="button" variant="outline" className="w-full mt-2 gap-2">
            <Receipt size={16} />
            Fechar pedido
          </Button>
        </div>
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
