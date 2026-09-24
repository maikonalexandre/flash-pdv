import { useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  ClipboardList,
  Pencil,
  Receipt,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { memo, useState } from "react";
import { toast } from "sonner";
import type { Order } from "@/_types/order";
import { OrderService } from "@/api/order-service";
import { AddProductModal } from "@/components/add-product-modal";
import { CloseOrderDialog } from "@/components/close-order-dialog";
import type { DeliveryInfoFormValues } from "@/components/delivery-info-form";
import { DeliveryInfoForm } from "@/components/delivery-info-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCancelOrderMutation } from "@/hooks/api/useCancelOrderMutation";
import { useCloseOrderMutation } from "@/hooks/api/useCloseOrderMutation";
import { useRemoveOrderItemMutation } from "@/hooks/api/useRemoveOrderItemMutation";
import { useUpdateDeliveryInfoMutation } from "@/hooks/api/useUpdateDeliveryInfoMutation";
import { useConfirmation } from "@/hooks/useConfirmation";
import { formatDeliveryAddress } from "@/utils/address";
import { toDecimalCurrency } from "@/utils/currency";
import { ORDER_STATUS_STYLES } from "@/utils/order-status";

type OrderViewProps = {
  order: Order;
  onOrderUpdated: (order: Order) => void;
};

const isOrderClosed = (status: string) =>
  status === "FINALIZADO" || status === "CANCELADO";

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
    queryClient.invalidateQueries({ queryKey: ["orders"] });

    try {
      const updatedOrder = await OrderService.getOpenOrder(order);
      if (updatedOrder.data) {
        onOrderUpdated(updatedOrder.data);
      }
    } catch (error) {
      console.error("Failed to refresh order", error);
    }
  };

  const handleRemoveItem = async (itemId: string, itemName: string) => {
    const action = await requestConfirmation({
      title: "Remover item?",
      description: `Deseja remover "${itemName}" do pedido?`,
    });

    if (action !== "confirmed") return;

    removeItemMutation.mutate(
      { orderId: order.id, itemId },
      {
        onSuccess: refreshOrder,
        onError: (error) => {
          console.error(error);
          toast.error("Erro ao remover item do pedido");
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
          toast.success("Informações de entrega atualizadas!");
          setIsEditDeliveryOpen(false);
          refreshOrder();
        },
        onError: (error) => {
          console.error(error);
          toast.error("Erro ao atualizar informações de entrega");
        },
      },
    );
  };

  const handleCloseOrder = (
    payments: {
      method: "DINHEIRO" | "CARTAO_CREDITO" | "CARTAO_DEBITO" | "PIX";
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
          toast.success("Pedido fechado com sucesso!");
          setIsCloseOrderOpen(false);
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          if (response.data) {
            onOrderUpdated(response.data);
          }
        },
        onError: (error) => {
          console.error(error);
          toast.error("Erro ao fechar pedido");
        },
      },
    );
  };

  const handleCancelOrder = async () => {
    const action = await requestConfirmation({
      title: "Cancelar pedido?",
      description: "Essa ação não pode ser desfeita.",
    });

    if (action !== "confirmed") return;

    cancelOrderMutation.mutate(order.id, {
      onSuccess: () => {
        toast.success("Pedido cancelado");
        queryClient.invalidateQueries({ queryKey: ["orders"] });
        refreshOrder();
      },
      onError: (error) => {
        console.error(error);
        toast.error("Erro ao cancelar pedido");
      },
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-lg h-[95%] min-w-0 flex flex-col">
      <div className="p-4 flex flex-col flex-1 min-h-0 min-w-0">
        <div className="shrink-0 min-w-0 pb-4 border-b border-zinc-100">
          <div className="flex justify-between items-baseline gap-2 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-lg font-semibold text-zinc-800 truncate">
                {order.type === "COMANDA" && `Comanda ${order.command_number}`}
                {order.type === "MESA" && `Mesa ${order.table_number}`}
                {order.type === "DELIVERY" &&
                  `Pedido #${order.number}${order.client_name ? ` — ${order.client_name}` : ""}`}
              </span>
              {order.type === "DELIVERY" && (
                <Badge
                  className={`shrink-0 ${ORDER_STATUS_STYLES[order.status]?.badge ?? "bg-zinc-100 text-zinc-600"}`}
                >
                  {ORDER_STATUS_STYLES[order.status]?.label ?? order.status}
                </Badge>
              )}
            </div>
            <span className="text-lg font-semibold text-zinc-800 shrink-0">
              {toDecimalCurrency(order.total_price)}
            </span>
          </div>

          {order.type === "DELIVERY" && (
            <div className="flex items-center gap-1.5 min-w-0 pb-4">
              <span className="text-xs text-zinc-500 truncate">
                {formatDeliveryAddress(order) || "Endereço não informado"}
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="shrink-0 flex items-center justify-center size-6 rounded-md bg-zinc-50 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 hover:border-zinc-300 transition-colors"
                    onClick={() => setIsEditDeliveryOpen(true)}
                  >
                    <Pencil size={13} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Editar endereço de entrega</TooltipContent>
              </Tooltip>
            </div>
          )}

          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-zinc-500">
            <span>Subtotal {toDecimalCurrency(order.subtotal)}</span>
            <span>Desconto {toDecimalCurrency(order.discount)}</span>
            <span>Taxa de serviço {toDecimalCurrency(order.service_tax)}</span>
          </div>
        </div>

        <div className="mt-2 flex-1 min-h-0 min-w-0 flex flex-col">
          {order.items?.length ? (
            <div className="flex-1 min-h-0 overflow-y-auto rounded-lg bg-zinc-50 p-3">
              <p className="flex items-center gap-2 font-medium mb-2 shrink-0">
                <ClipboardList size={16} className="text-zinc-500" />
                Itens do pedido
              </p>

              <div className="divide-y divide-zinc-200/70">
                {order.items.map((item) => (
                  <div key={item.id} className="py-2">
                    <div className="flex items-center gap-2 text-zinc-700">
                      <span className="flex-1 min-w-0 font-medium truncate">
                        {item.name}
                      </span>
                      <span className="w-16 text-center text-zinc-500">
                        {item.amount}x
                      </span>
                      <span className="w-16 text-right font-medium">
                        {toDecimalCurrency(item.total_price)}
                      </span>
                      {!closed && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="w-6 text-zinc-400 hover:text-destructive"
                          disabled={removeItemMutation.isPending}
                          onClick={() => handleRemoveItem(item.id, item.name)}
                        >
                          <X size={12} />
                        </Button>
                      )}
                    </div>
                    {item.options?.map((op) => (
                      <div
                        key={op.id}
                        className="flex items-center gap-2 pl-1 text-xs text-zinc-400"
                      >
                        - {op.name}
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

        {closed ? (
          <div className="shrink-0 mt-4 rounded-lg bg-zinc-50 px-3 py-2.5 text-center text-sm text-zinc-500">
            {order.status === "FINALIZADO"
              ? "Pedido finalizado"
              : "Pedido cancelado"}
          </div>
        ) : (
          <div className="shrink-0 mt-4 flex gap-2">
            <Button
              type="button"
              className="flex-1 gap-2"
              onClick={() => setIsAddProductModalOpen(true)}
            >
              <ShoppingCart size={16} />
              Adicionar item
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1 gap-2"
              disabled={!order.items?.length}
              onClick={() => setIsCloseOrderOpen(true)}
            >
              <Receipt size={16} />
              Fechar pedido
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="flex-1 gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
              disabled={cancelOrderMutation.isPending}
              onClick={handleCancelOrder}
            >
              <Ban size={16} />
              Cancelar pedido
            </Button>
          </div>
        )}
      </div>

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

      {order.type === "DELIVERY" && (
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
                clientName: order.client_name ?? "",
                clientPhone: order.client_phone ?? "",
                clientCpf: order.client_cpf ?? "",
                street: order.delivery_address_street ?? "",
                number: order.delivery_address_number ?? "",
                district: order.delivery_address_district ?? "",
                city: order.delivery_address_city ?? "",
                state: order.delivery_address_state ?? "",
                postalCode: order.delivery_address_postal_code ?? "",
                reference: order.delivery_address_reference ?? "",
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
});
