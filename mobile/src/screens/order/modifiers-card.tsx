import Lucide from "@react-native-vector-icons/lucide";
import { useState } from "react";
import { Pressable, Text, TouchableOpacity, View } from "react-native";
import type { Modifier, Option } from "../../_types/product";
import { cn } from "../../utils/cn";

type SelectedOption = {
  id: string;
  name: string;
  price: number;
};

type ModifiersCardProps = {
  modifier: Modifier;
  value: SelectedOption[];
  onChange: (value: SelectedOption[]) => void;
};

export const ModifiersCard = ({
  modifier,
  onChange,
  value,
}: ModifiersCardProps) => {
  const [visible, setVisible] = useState<boolean>(false);
  const isSingleSelection = modifier.max_selections === 1;

  const handleSelectOption = (op: Option) => {
    const exists = value.find((e) => e.id === op.id);

    if (exists) {
      onChange(value.filter((e) => e.id !== op.id));
      return;
    }

    if (isSingleSelection) {
      onChange([{ id: op.id, name: op.name, price: op.price }]);
      return;
    }

    if (value.length >= modifier.max_selections) {
      return;
    }

    onChange([...value, { id: op.id, name: op.name, price: op.price }]);
  };

  const getIsSelected = (id: string) => {
    return value.find((e) => e.id === id);
  };

  const getModifierHelpText = () => {
    if (modifier.max_selections === modifier.min_selections) {
      if (modifier.max_selections === 1) {
        return "Selecione uma opção!";
      }

      return `Selecione ${modifier.max_selections} opções!`;
    }

    if (modifier.max_selections > modifier.min_selections) {
      if (modifier.min_selections > 0)
        return `Selecione pelo menos ${modifier.min_selections} opções!`;

      return `Selecione até ${modifier.max_selections} opções!`;
    }

    return `Selecione ${modifier.max_selections} opções`;
  };

  return (
    <View>
      <Pressable
        className="flex-row justify-between items-center"
        onPress={() => setVisible(!visible)}
      >
        <View>
          <Text>{modifier.name}</Text>
          <Text className="text-xs font-extralight text-zinc-400 mb-1">
            {getModifierHelpText()}
          </Text>
        </View>
        <View>
          <Lucide name={visible ? "chevron-up" : "chevron-down"} />
        </View>
      </Pressable>

      {visible && (
        <View className="gap-0.5 mt-2">
          {modifier.options.map((op) => {
            return (
              <TouchableOpacity
                key={op.id}
                className="flex-row gap-2 items-center"
                onPress={() => handleSelectOption(op)}
              >
                <View className="h-4 w-4 border border-zinc-300 rounded-full items-center justify-center">
                  <View
                    className={cn(
                      getIsSelected(op.id) &&
                        "bg-zinc-300 h-3 w-3 rounded-full",
                    )}
                  />
                </View>
                <Text className="text-sm text-zinc-600">{op.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
};
