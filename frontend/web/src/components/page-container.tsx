import { cn } from "@/lib/utils";
import { ReactNode } from "react";

export const Container = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  return (
    <div className={cn("flex flex-col h-[calc(100vh-10rem)]", className)}>
      {children}
    </div>
  );
};
