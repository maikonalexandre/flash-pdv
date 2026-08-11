import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Text, TouchableOpacity, View } from "react-native";
import z from "zod";
import { TextInput } from "../../components/ui/text-input";
import { useLogin } from "../../hooks/api/useLogin";

const schema = z.object({
  password: z.string().min(1, "A senha é obrigatória!"),
  username: z.string().min(1, "O nome de usuário é obrigatório!"),
});

export const AuthScreen = () => {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { username: "", password: "" },
  });

  const { LogIn } = useLogin();

  return (
    <View className="flex-1">
      <TextInput
        control={control}
        name="username"
        label="Nome de Usuário"
        className="border border-zinc-200 rounded px-2"
      />

      <View className="h-2" />

      <TextInput
        control={control}
        name="password"
        label="Senha"
        className="border border-zinc-200 rounded px-2"
      />

      <TouchableOpacity
        className="mt-2 p-2 rounded bg-emerald-400"
        onPress={handleSubmit((data) => {
          LogIn({ login: data.username, pin: data.password });
        })}
      >
        <Text className="text-white font-semibold">Confirmar</Text>
      </TouchableOpacity>
    </View>
  );
};
