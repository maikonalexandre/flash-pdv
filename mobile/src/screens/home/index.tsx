import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import type { APIResponse } from "../../_types/api";
import type { Order } from "../../_types/order";
import { getCommandByNumber } from "../../api/command";
import {
  createOrder,
  getOrderByCommandNumber,
  getOrderByTableNumber,
} from "../../api/order";
import { getTableByNumber } from "../../api/table";
import { Keypad } from "../../components/keypad";
import { Picker } from "../../components/picker";
import { useConfirmation } from "../../hooks/useConfirmation";
import { useOrderStoreActions } from "../../store/order-store";
import { useSettingsStore } from "../../store/settings-store";

export const HomeScreen = () => {
  const [number, setNumber] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const { orderType, actions: useSettingsActions } = useSettingsStore();
  const [error, setError] = useState("");
  const navigation = useNavigation();

  const { requestConfirmation } = useConfirmation();
  const actions = useOrderStoreActions();

  const ensureOrderExists = async ({
    getOrder,
  }: {
    getOrder: (p: string | number) => Promise<APIResponse<Order[]>>;
  }) => {
    const order = await getOrder(number);

    if (order.data.length === 0) {
      const action = await requestConfirmation({
        title: `Não há um pedido aberto para essa ${orderType.label.toLocaleLowerCase()}!`,
        description: "Deseja abrir um novo pedido?",
      });

      if (action === "confirmed") {
        await createOrder({
          priority: "NORMAL",
          type: orderType.value,
          service_tax: 0,
          table_number: orderType.value === "MESA" ? Number(number) : undefined,
          command_number:
            orderType.value === "COMANDA" ? Number(number) : undefined,
        });

        const newOrder = await getOrder(number);
        return newOrder.data[0];
      }

      return;
    }

    return order.data[0];
  };

  const onNext = async () => {
    if (!number) {
      setError(`Selecione uma ${orderType.label.toLocaleLowerCase()}!`);
      return;
    }

    setLoading(true);

    try {
      orderType.value === "MESA"
        ? await getTableByNumber(number)
        : await getCommandByNumber(number);
    } catch (error) {
      console.log(error);
      setError(`${orderType.label} não encontrada ou não cadastrada!`);
      setLoading(false);
      return;
    }

    try {
      const order = await ensureOrderExists({
        getOrder:
          orderType.value === "MESA"
            ? getOrderByTableNumber
            : getOrderByCommandNumber,
      });
      if (order) {
        actions.setCurrentOrder(order);
        navigation.navigate("Order", { number });
      }
      setLoading(false);
      return;
    } catch (error) {
      console.log(error);
      setError("Ouve um erro ao buscar pedido!");
      setLoading(false);
      return;
    }
  };

  return (
    <View className="">
      <View className="mx-1">
        <Picker
          title={orderType.label}
          onSelect={(value) => useSettingsActions.setOrderType(value)}
          options={[
            { label: "Mesa", value: "MESA" },
            { label: "Comanda", value: "COMANDA" },
          ]}
        />

        <Text className="p-2 border-b border-b-zinc-400 w-6/6">{number}</Text>
        <Text className="mt-1 mb-3 text-red-600 text-xs">{error}</Text>
      </View>

      <Keypad
        onPress={(str) => {
          setError("");
          setNumber((s) => s + str);
        }}
        onBack={() => setNumber((s) => s.slice(0, -1))}
        onNext={onNext}
      />
      {loading && <ActivityIndicator className="mt-1.5" />}
    </View>
  );
};
