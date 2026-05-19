import { Outlet } from "react-router-dom";
import { Menu } from "./menu";
import { Header } from "./window/header";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmationProvider } from "@/hooks/useConfirmatiion";

export function Layout() {
  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden antialiased">
      <ConfirmationProvider>
        <Toaster richColors theme="light" position="top-center" />
        <Header />

        <div className="flex flex-col flex-1 px-8 pt-6">
          <Outlet />
        </div>
        <Menu />
      </ConfirmationProvider>
    </div>
  );
}
