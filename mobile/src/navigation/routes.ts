import { createStaticNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { HeaderBuilder } from "../components/actions";
import { WithLayout } from "../components/layout";
import { AuthScreen } from "../screens/auth";
import { HomeScreen } from "../screens/home";
import OrderScreen from "../screens/order";
import { OrderDetailsScreen } from "../screens/order-details";
import { SettingsScreen } from "../screens/settings";
import { SetupScreen } from "../screens/setup";
import { useAuthStore } from "../store/auth-store";
import { useSettingsStore } from "../store/settings-store";

const getInicialRouteName = () => {
  const serverURL = useSettingsStore.getState().serverURL;
  const token = useAuthStore.getState().authToken;

  if (!serverURL) return "Setup";
  if (!token) return "Auth";

  return "Home";
};

export const Stack = createNativeStackNavigator({
  screenOptions: {
    headerStyle: { backgroundColor: "#f1f1f1" },
    title: "Flash PDV",
    animation: "fade",
    headerTitleStyle: {
      fontWeight: "600",
      fontSize: 20,
    },

    headerRight: HeaderBuilder(),
  },
  screens: {
    Home: {
      screen: WithLayout(HomeScreen),
      options: { headerBackVisible: false },
    },
    Setup: WithLayout(SetupScreen),
    Auth: WithLayout(AuthScreen),
    Settings: WithLayout(SettingsScreen),
    OrderDetails: {
      screen: WithLayout(OrderDetailsScreen),
      options: { headerRight: HeaderBuilder(["Print"]) },
    },
    Order: {
      screen: OrderScreen,
      options: {
        headerRight: HeaderBuilder(["OrderDetails"]),
      },
    },
  },

  initialRouteName: getInicialRouteName(),
});

export const RootStack = createStaticNavigation(Stack);
