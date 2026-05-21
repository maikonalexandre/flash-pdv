import { CircleAlert } from "lucide-react";
import { useContext } from "react";

import {
  createContext,
  type ReactNode,
  useCallback,
  useMemo,
  useReducer,
  useRef,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type State = {
  open: boolean;
  title: string;
  description: string;
};

type ConfirmationContextProps = {
  requestConfirmation: ({
    title,
    description,
  }: Omit<State, "open">) => Promise<"confirmed" | "canceled">;
};

export const ConfirmationContext = createContext(
  {} as ConfirmationContextProps,
);

type Action = {
  type: "request-confirmation" | "close";
  payload: Omit<State, "open">;
};

const reducer = (_: State, action: Action): State => {
  switch (action.type) {
    case "request-confirmation":
      return {
        open: true,
        description: action.payload.description,
        title: action.payload.title,
      };
    case "close":
      return { open: false, description: "", title: "" };
  }
};

export const ConfirmationProvider = ({ children }: { children: ReactNode }) => {
  const ref = useRef<(v: "confirmed" | "canceled") => void>(() => {});
  const [state, dispatch] = useReducer(reducer, {
    open: false,
    title: "",
    description: "",
  });

  const onClose = useCallback((action: "confirmed" | "canceled") => {
    ref.current?.(action);
    dispatch({
      type: "close",
      payload: { description: "", title: "" },
    });
  }, []);

  const value = useMemo(() => {
    return {
      requestConfirmation: ({ title, description }: Omit<State, "open">) => {
        dispatch({
          type: "request-confirmation",
          payload: {
            description,
            title,
          },
        });

        return new Promise<"confirmed" | "canceled">((resolve) => {
          ref.current = resolve;
        });
      },
    };
  }, []);

  return (
    <ConfirmationContext.Provider value={value}>
      <div>
        <Dialog open={state.open} onOpenChange={() => onClose("canceled")}>
          <DialogContent>
            <DialogHeader className="items-center">
              <CircleAlert size={80} />
              <DialogTitle className="mt-4">{state.title}</DialogTitle>
              <DialogDescription>{state.description}</DialogDescription>
              <div className="flex gap-4 mt-4">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => onClose("canceled")}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onClose("confirmed")}
                >
                  Confirmar
                </Button>
              </div>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>
      {children}
    </ConfirmationContext.Provider>
  );
};

export const useConfirmation = () => {
  const context = useContext(ConfirmationContext);

  if (context === undefined)
    throw new Error(
      "useConfirmation must be used within a ConfirmationProvider",
    );

  return context;
};
