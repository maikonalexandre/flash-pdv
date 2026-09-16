import { useQueryClient } from "@tanstack/react-query";
import {
  ClipboardList,
  Pencil,
  Receipt,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { memo, useState } from "react";
import { toast } from "sonner";
import type { Order } from "@/_types/order";
import { OrderService } from "@/api/order-service";
import { AddProductModal } from "@/components/add-product-modal";
import type { DeliveryInfoFormValues } from "@/components/delivery-info-form";
import { DeliveryInfoForm } from "@/components/delivery-info-form";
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
import { useRemoveOrderItemMutation } from "@/hooks/api/useRemoveOrderItemMutation";
import { useUpdateDeliveryInfoMutation } from "@/hooks/api/useUpdateDeliveryInfoMutation";
import { useConfirmation } from "@/hooks/useConfirmation";
import { formatDeliveryAddress } from "@/utils/address";
import { toDecimalCurrency } from "@/utils/currency";

type OrderViewProps = {
  order: Order;
  onOrderUpdated: (order: Order) => void;
};

export const OrderView = memo(({ order, onOrderUpdated }: OrderViewProps) => {
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [isEditDeliveryOpen, setIsEditDeliveryOpen] = useState(false);
  const queryClient = useQueryClient();
  const { requestConfirmation } = useConfirmation();
  const removeItemMutation = useRemoveOrderItemMutation();
  const updateDeliveryInfoMutation = useUpdateDeliveryInfoMutation();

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
          <p className="flex items-center gap-2 font-medium mb-4 shrink-0">
            <ClipboardList size={16} className="text-zinc-500" />
            Itens do pedido
          </p>

          {order.items?.length ? (
            <div className="flex-1 min-h-0 overflow-y-auto -mx-1 px-1">
              <div className="flex items-center gap-2 px-2 text-xs font-medium text-zinc-400 uppercase tracking-wide border-b border-zinc-100 pb-1.5">
                <span className="flex-1">Produto</span>
                <span className="w-16 text-center">Qtd.</span>
                <span className="w-16 text-right">Preço</span>
                <span className="w-6" />
              </div>

              <div className="divide-y divide-zinc-50">
                {order.items.map((item) => (
                  <div key={item.id} className="py-2">
                    <div className="flex items-center gap-2 px-2 text-zinc-700">
                      <span className="flex-1 min-w-0 font-medium truncate">
                        {item.name}
                      </span>
                      <span className="w-16 text-center text-zinc-500">
                        {item.amount}x
                      </span>
                      <span className="w-16 text-right font-medium">
                        {toDecimalCurrency(item.total_price)}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        className="w-6 text-zinc-400 hover:text-destructive"
                        disabled={removeItemMutation.isPending}
                        onClick={() => handleRemoveItem(item.id, item.name)}
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                    {item.options?.map((op) => (
                      <div
                        key={op.id}
                        className="flex items-center gap-2 px-2 text-xs text-zinc-400"
                      >
                        <span className="flex-1 min-w-0 pl-4 truncate">
                          - {op.name}
                        </span>
                        <span className="w-16 text-center">{item.amount}x</span>
                        <span className="w-16 text-right">
                          {toDecimalCurrency(op.price)}
                        </span>
                        <span className="w-6" />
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
        order={order}
        onOrderUpdated={onOrderUpdated}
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
