import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Order } from "@/_types/order";
import { CommandService } from "@/api/command-service";
import { OrderService } from "@/api/order-service";
import { OrderView } from "@/components/order-view";
import { queryClient } from "@/config/react-query";
import { useConfirmation } from "@/hooks/useConfirmation";
import { cn } from "@/lib/utils";

const ACTIVE_STATUSES = "ABERTO,CONFIRMADO,EM_PREPARO,PRONTO";

export const Command = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const { requestConfirmation } = useConfirmation();

  const commands = useQuery({
    queryKey: ["commands"],
    queryFn: CommandService.list,
    refetchInterval: 5000,
  });

  const orders = useQuery({
    queryKey: ["orders", { type: "COMANDA", status: ACTIVE_STATUSES }],
    queryFn: async () =>
      OrderService.list({ type: "COMANDA", status: ACTIVE_STATUSES }),
    refetchInterval: 5000,
  });

  const commandsWithOpenOrders = commands.data?.data.map((command) => {
    const hasOpenOrder = orders.data?.data.some(
      (order) => order.command_number === command.number,
    );
    return {
      ...command,
      hasOpenOrder,
    };
  });

  const filteredCommands = commandsWithOpenOrders?.filter((c) =>
    c.number.toString().includes(searchTerm),
  );

  const handleCommandClick = async (commandNumber: number) => {
    const selectedOrder = orders.data?.data.find(
      (order) => order.command_number === commandNumber,
    );

    if (!selectedOrder) {
      const action = await requestConfirmation({
        title: "Pedido não encontrado!",
        description: `Deseja abrir um novo pedido para a comanda ${commandNumber}?`,
      });

      if (action === "confirmed") {
        try {
          await OrderService.createOrder({
            priority: "NORMAL",
            type: "COMANDA",
            service_tax: 0,
            command_number: commandNumber,
          });

          const newOrder =
            await OrderService.getOrderByCommandNumber(commandNumber);
          setSelectedOrder(newOrder.data[0]);

          queryClient.invalidateQueries({ queryKey: ["orders", "commands"] });
        } catch (_error) {
          toast.error(`Erro ao abrir pedido para a comanda ${commandNumber}`);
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
            placeholder="Buscar comanda pelo número..."
            className="bg-transparent border-none focus:outline-none text-sm w-full"
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 overflow-y-auto flex-1 min-h-0 content-start pr-1 pb-1">
          {filteredCommands?.map((c) => {
            const isSelected = selectedOrder?.command_number === c.number;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleCommandClick(c.number)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border px-3 py-4 shadow-sm transition-colors",
                  isSelected
                    ? "bg-blue-50 border-blue-400"
                    : "bg-white border-transparent hover:border-zinc-200 hover:shadow",
                )}
              >
                <ClipboardList
                  size={18}
                  className={isSelected ? "text-blue-500" : "text-zinc-300"}
                />
                <p className="text-xl font-semibold text-zinc-800">
                  {c.number}
                </p>
                <span
                  className={cn(
                    "text-[11px] font-medium px-2 py-0.5 rounded-full",
                    c.hasOpenOrder
                      ? "bg-orange-100 text-orange-600"
                      : "bg-zinc-100 text-zinc-500",
                  )}
                >
                  {c.hasOpenOrder ? "Ocupada" : "Livre"}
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
            <ClipboardList size={32} />
            <p className="text-sm">Selecione uma comanda para ver o pedido</p>
          </div>
        )}
      </div>
    </div>
  );
};
