import { useNavigation } from "@react-navigation/native";
import mutation from "swr/mutation";
import type { APIResponse } from "../../_types/api";
import { api } from "../../config/axios";
import { useAuthStoreActions } from "../../store/auth-store";

export const useLogin = () => {
  const actions = useAuthStoreActions();
  const navigation = useNavigation();

  const { trigger, error, isMutating } = mutation(
    "/auth/login",
    async (url, { arg }: { arg: { login: string; pin: string } }) => {
      const response = await api.post<APIResponse<{ token: string }>>(url, arg);
      return response.data;
    },
    {
      onSuccess: (data) => {
        if (data.success) {
          actions.setAuthToken(data.data.token);
          navigation.navigate("Home");
        }
      },
    },
  );

  return {
    LogIn: trigger,
    isMutating,
    error,
  };
};
