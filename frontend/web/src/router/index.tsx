import { createHashRouter } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Layout } from "@/components/layout";
import { Auth } from "@/pages/auth";
import { Home } from "@/pages/home";
import { Command } from "@/pages/order/command";
import { Delivery } from "@/pages/order/delivery";
import { Table } from "@/pages/order/table";
import { Ticket } from "@/pages/order/ticket";
import { Setup } from "@/pages/setup";

const dashboard = [
  { path: "/dashboard/table", element: <Table /> },
  { path: "/dashboard/command", element: <Command /> },
  { path: "/dashboard/delivery", element: <Delivery /> },
  { path: "/dashboard/ticket", element: <Ticket /> },
];

export const router = createHashRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { path: "/", element: <Setup /> },
      { path: "/home", element: <Home /> },
      { path: "/auth", element: <Auth /> },
      {
        path: "/dashboard",
        element: <DashboardLayout />,
        children: dashboard,
      },
    ],
  },
]);
