import { useQuery } from "@tanstack/react-query";
import { Search, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Order } from "@/_types/order";
import { OrderService } from "@/api/order-service";
import { TableService } from "@/api/table-service";
import { OrderView } from "@/components/order-view";
import { queryClient } from "@/config/react-query";
import { useConfirmation } from "@/hooks/useConfirmation";
import { cn } from "@/lib/utils";

const ACTIVE_STATUSES = "ABERTO,CONFIRMADO,EM_PREPARO,PRONTO";

export const Table = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const { requestConfirmation } = useConfirmation();

  const tables = useQuery({
    queryKey: ["tables"],
    queryFn: TableService.list,
    refetchInterval: 5000,
  });

  const orders = useQuery({
    queryKey: ["orders", { type: "MESA", status: ACTIVE_STATUSES }],
    queryFn: async () =>
      OrderService.list({ type: "MESA", status: ACTIVE_STATUSES }),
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
        title: "Pedido não encontrado!",
        description: `Deseja abrir um novo pedido para a mesa ${tableNumber}?`,
      });

      if (action === "confirmed") {
        try {
          await OrderService.createOrder({
            priority: "NORMAL",
            type: "MESA",
            service_tax: 0,
            table_number: tableNumber,
          });

          const newOrder =
            await OrderService.getOrderByTableNumber(tableNumber);
          setSelectedOrder(newOrder.data[0]);

          queryClient.invalidateQueries({ queryKey: ["orders", "tables"] });
        } catch (_error) {
          toast.error(`Erro ao abrir pedido para a mesa ${tableNumber}`);
        }
      }

      return;
    }

    setSelectedOrder(selectedOrder || null);
  };

  return (
    <div className="h-full flex overflow-x-hidden bg-neutral-50">
      <div className="w-1/2 min-w-0 p-4 flex flex-col">
        <div className="flex items-center gap-2 bg-white shadow rounded-lg px-3 py-2.5 shrink-0">
          <Search size={16} className="text-zinc-400" />
          <input
            placeholder="Buscar mesa pelo número..."
            className="bg-transparent border-none focus:outline-none text-sm w-full"
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 overflow-y-auto flex-1 min-h-0 content-start pr-1 pb-1">
          {filteredTables?.map((t) => {
            const isSelected = selectedOrder?.table_number === t.number;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTableClick(t.number)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-lg border px-3 py-4 shadow-sm transition-colors",
                  isSelected
                    ? "bg-blue-50 border-blue-400"
                    : "bg-white border-transparent hover:border-zinc-200 hover:shadow",
                )}
              >
                <UtensilsCrossed
                  size={18}
                  className={isSelected ? "text-blue-500" : "text-zinc-300"}
                />
                <p className="text-xl font-semibold text-zinc-800">
                  {t.number}
                </p>
                <span
                  className={cn(
                    "text-[11px] font-medium px-2 py-0.5 rounded-full",
                    t.hasOpenOrder
                      ? "bg-orange-100 text-orange-600"
                      : "bg-zinc-100 text-zinc-500",
                  )}
                >
                  {t.hasOpenOrder ? "Ocupada" : "Livre"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="w-1/2 min-w-0 p-4">
        {selectedOrder ? (
          <OrderView order={selectedOrder} onOrderUpdated={setSelectedOrder} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-200 text-zinc-400">
            <UtensilsCrossed size={32} />
            <p className="text-sm">Selecione uma mesa para ver o pedido</p>
          </div>
        )}
      </div>
    </div>
  );
};
