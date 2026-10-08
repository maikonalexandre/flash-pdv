import type { APIResponse } from "../_types/api";
import type { Order } from "../_types/order";
import { api } from "../config/axios";
import type { OrderProduct } from "../store/order-store";

const ACTIVE_DINE_IN_STATUSES = "ABERTO,CONFIRMADO,EM_PREPARO,PRONTO";

export const getOrderByTableNumber = async (tableNumber: string | number) => {
  const response = await api.get<APIResponse<Order[]>>(`/order/list`, {
    params: {
      table_number: tableNumber,
      status: ACTIVE_DINE_IN_STATUSES,
    },
  });

  return response.data;
};

export const getOrderByCommandNumber = async (
  commandNumber: string | number,
) => {
  const response = await api.get<APIResponse<Order[]>>(`/order/list`, {
    params: {
      command_number: commandNumber,
      status: ACTIVE_DINE_IN_STATUSES,
    },
  });

  return response.data;
};

type CreateOrderProps = {
  type: "MESA" | "COMANDA";
  priority: "NORMAL";
  table_number?: number;
  service_tax?: number;
  command_number?: number;
};

export const createOrder = async ({
  type,
  priority,
  table_number,
  service_tax,
  command_number,
}: CreateOrderProps) => {
  const response = await api.post("/order", {
    type,
    priority,
    table_number,
    service_tax,
    command_number,
  });

  return response.data;
};

export const addProduct = async ({
  orderId,
  products,
}: {
  orderId: string;
  products: OrderProduct[];
}) => {
  const response = await api.post(`/order/${orderId}/add/products`, {
    products,
  });
  return response.data;
};
