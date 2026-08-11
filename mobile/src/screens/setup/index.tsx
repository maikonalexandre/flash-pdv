import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigation } from "@react-navigation/native";
import { useForm } from "react-hook-form";
import { Text, TouchableOpacity, View } from "react-native";
import { z } from "zod";
import { TextInput } from "../../components/ui/text-input";
import { useSettingsStoreActions } from "../../store/settings-store";

const schema = z.object({
  serverUrl: z
    .string({ message: "URL é obrigatória!" })
    .url({ message: "URL inválida!" }),
});

export const SetupScreen = () => {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { serverUrl: "" },
  });

  const { setServerURL } = useSettingsStoreActions();
  const navigation = useNavigation();

  return (
    <View>
      <TextInput
        control={control}
        name="serverUrl"
        label="URL do Servidor"
        className="border rounded border-zinc-200 px-2"
      />

      <TouchableOpacity
        className="mt-2 p-2 rounded bg-emerald-400"
        onPress={handleSubmit(({ serverUrl }) => {
          setServerURL(serverUrl);
          navigation.navigate("Auth");
        })}
      >
        <Text className="text-white font-semibold">Confirmar</Text>
      </TouchableOpacity>
    </View>
  );
};
