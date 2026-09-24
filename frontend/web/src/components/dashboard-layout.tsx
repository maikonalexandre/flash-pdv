import { ClipboardList, Store, Truck, UtensilsCrossed } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const MENU = [
  { title: "Mesa", path: "/dashboard/table", icon: UtensilsCrossed },
  { title: "Comanda", path: "/dashboard/command", icon: ClipboardList },
  { title: "Entrega", path: "/dashboard/delivery", icon: Truck },
  { title: "Balcão", path: "/dashboard/ticket", icon: Store },
];

export const DashboardLayout = () => {
  const location = useLocation();

  return (
    <div className="h-full flex flex-col">
      <div className="flex gap-1 px-4 bg-white border-b border-zinc-200 shrink-0">
        {MENU.map((e) => {
          const isActive = location.pathname.includes(e.path);

          return (
            <Link key={e.path} to={e.path} viewTransition className="relative">
              <div
                className={cn(
                  "flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors",
                  isActive
                    ? "text-blue-600"
                    : "text-zinc-500 hover:text-zinc-700",
                )}
              >
                <e.icon size={16} />
                {e.title}
              </div>
              <div
                className={cn(
                  "absolute inset-x-3 -bottom-px h-0.5 rounded-full transition-colors",
                  isActive ? "bg-blue-500" : "bg-transparent",
                )}
              />
            </Link>
          );
        })}
      </div>
      <div className="flex-1 min-h-0">
        <Outlet />
      </div>
    </div>
  );
};
