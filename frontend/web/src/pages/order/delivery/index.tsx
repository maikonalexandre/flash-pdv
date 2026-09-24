import { useQuery } from "@tanstack/react-query";
import { Search, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Order } from "@/_types/order";
import { OrderService } from "@/api/order-service";
import type { DeliveryInfoFormValues } from "@/components/delivery-info-form";
import { DeliveryInfoForm } from "@/components/delivery-info-form";
import { OrderView } from "@/components/order-view";
import { queryClient } from "@/config/react-query";
import { cn } from "@/lib/utils";
import { formatDeliveryAddress } from "@/utils/address";
import { ORDER_STATUS_STYLES } from "@/utils/order-status";

const ACTIVE_STATUSES = "ABERTO,CONFIRMADO,EM_PREPARO,PRONTO,SAIU_ENTREGA";

export const Delivery = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const orders = useQuery({
    queryKey: ["orders", { type: "DELIVERY", status: ACTIVE_STATUSES }],
    queryFn: async () =>
      OrderService.list({ type: "DELIVERY", status: ACTIVE_STATUSES }),
    refetchInterval: 5000,
  });

  const filteredOrders = orders.data?.data.filter((order) =>
    (order.client_name ?? "").toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleCreateOrder = async (values: DeliveryInfoFormValues) => {
    setIsCreating(true);

    try {
      const created = await OrderService.createOrder({
        type: "DELIVERY",
        priority: "NORMAL",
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
        queryClient.invalidateQueries({ queryKey: ["orders"] });
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro ao criar pedido de delivery");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="h-full flex overflow-x-hidden bg-neutral-50">
      <div className="w-1/2 min-w-0 p-4 flex flex-col">
        <div className="flex items-center gap-2 bg-white shadow rounded-lg px-3 py-2.5 shrink-0">
          <Search size={16} className="text-zinc-400" />
          <input
            placeholder="Buscar pelo nome do cliente..."
            className="bg-transparent border-none focus:outline-none text-sm w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div
          className="mt-8 flex flex-col gap-2 overflow-y-auto flex-1 min-h-0 pr-1 pb-1"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          {filteredOrders?.length ? (
            filteredOrders.map((order) => {
              const isSelected = selectedOrder?.id === order.id;
              const status = ORDER_STATUS_STYLES[order.status];
              const address = formatDeliveryAddress(order);

              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() =>
                    setSelectedOrder((prev) =>
                      prev?.id === order.id ? null : order,
                    )
                  }
                  className={cn(
                    "w-full text-left flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors shrink-0",
                    isSelected
                      ? "bg-blue-50 border-blue-400"
                      : "bg-white border-transparent hover:border-zinc-200 hover:shadow-sm",
                  )}
                >
                  <span
                    className={cn(
                      "size-2 rounded-full shrink-0",
                      status?.dot ?? "bg-zinc-300",
                    )}
                    title={status?.label ?? order.status}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-zinc-800 truncate">
                      #{order.number} — {order.client_name || "Sem nome"}
                    </p>
                    {address && (
                      <p className="text-[11px] text-zinc-400 truncate">
                        {address}
                      </p>
                    )}
                    <p className="text-xs text-zinc-400">
                      {status?.label ?? order.status}
                    </p>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-zinc-300">
              <Truck size={28} />
              <p className="text-sm text-zinc-400">
                Nenhum pedido de delivery no momento
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="w-1/2 min-w-0 p-4">
        {selectedOrder ? (
          <OrderView order={selectedOrder} onOrderUpdated={setSelectedOrder} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg h-full flex flex-col p-4 overflow-y-auto">
            <div className="flex items-center gap-2 mb-4 shrink-0">
              <Truck size={18} className="text-zinc-500" />
              <h2 className="font-semibold text-zinc-800">
                Novo pedido de delivery
              </h2>
            </div>
            <DeliveryInfoForm
              submitLabel="Criar pedido"
              isSubmitting={isCreating}
              onSubmit={handleCreateOrder}
              fullWidthSubmit
            />
          </div>
        )}
      </div>
    </div>
  );
};
