import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Calendar, Home, Plus } from "lucide-react";
import { Link } from "react-router-dom";

export const Menu = () => {
  return (
    <div className="flex items-center justify-center w-full p-4">
      <div className=" shadow-lg p-1.5 rounded-full flex items-center gap-2 text-zinc-700">
        <Tooltip delayDuration={1500}>
          <TooltipTrigger asChild>
            <Link
              to="/"
              viewTransition
              className="h-8 w-8 rounded-full  flex items-center justify-center p-2 cursor-pointer hover:bg-foreground/10 transition-colors"
            >
              <Home />
            </Link>
          </TooltipTrigger>
          <TooltipContent>Inicio</TooltipContent>
        </Tooltip>

        {/* <Tooltip delayDuration={1500}>
          <TooltipTrigger asChild>
            <Link
              to="/topics"
              viewTransition
              className="h-8 w-8 rounded-full flex items-center justify-center p-2 cursor-pointer hover:bg-foreground/10 transition-colors"
            >
              <File />
            </Link>
          </TooltipTrigger>
          <TooltipContent>Tópicos</TooltipContent>
        </Tooltip> */}

        <Link
          to="/new-topic"
          viewTransition
          className="h-8 w-8 rounded-full bg-emerald-500 flex items-center justify-center p-2 cursor-pointer hover:bg-emerald-600 transition-colors text-white"
        >
          <Plus />
        </Link>
        <Tooltip delayDuration={1500}>
          <TooltipTrigger asChild>
            <Link
              to="/calendar"
              viewTransition
              className="h-8 w-8 rounded-full flex items-center justify-center p-2 cursor-pointer hover:bg-foreground/10 transition-colors"
            >
              <Calendar />
            </Link>
          </TooltipTrigger>
          <TooltipContent>Calendário</TooltipContent>
        </Tooltip>
        {/* <Tooltip delayDuration={1500}>
          <TooltipTrigger asChild>
            <Link
              to="/profile"
              viewTransition
              className="h-8 w-8 rounded-full flex items-center justify-center p-2 cursor-pointer hover:bg-foreground/10 transition-colors"
            >
              <User />
            </Link>
          </TooltipTrigger>
          <TooltipContent>Perfil</TooltipContent>
        </Tooltip> */}
      </div>
    </div>
  );
};
