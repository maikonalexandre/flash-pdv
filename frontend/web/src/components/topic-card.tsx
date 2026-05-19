import { format, isAfter, startOfDay } from "date-fns";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { ptBR } from "date-fns/locale";
import { Button } from "./ui/button";
import { FileSliders, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { cn } from "@/lib/utils";
import { useConfirmation } from "@/hooks/useConfirmatiion";

type TopicCardProps = {
  title: string;
  studiedAt: Date;
  reviewCycle: Date[];
  category: string;
  notes?: string;
  id: number;
  onDelete?: (id: number) => void;
};

export const TopicCard = ({
  category,
  title,
  studiedAt,
  notes,
  reviewCycle,
  id,
  onDelete,
}: TopicCardProps) => {
  const { requestConfirmation } = useConfirmation();

  const reviewCycleNumber = reviewCycle.reduce((acc, curr) => {
    if (isAfter(startOfDay(curr), new Date())) {
      return acc;
    }

    return acc + 1;
  }, 0);

  const reviewCyclePercentage = (reviewCycleNumber / reviewCycle.length) * 100;

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    requestConfirmation({
      title: "Tem certeza que deseja excluir esse tópico?",
      description: "Todo o seu progresso será perdido!",
    }).then((action) => {
      if (action == "confirmed" && onDelete && id) {
        onDelete(id);
      }
    });
  };

  return (
    <div className="border rounded-md p-4 px-6 shadow-xs transition-transform">
      <div className="flex justify-between items-center">
        <Badge variant="secondary" className="text-xs rounded-md">
          {category}
        </Badge>
        <div className="flex items-center">
          {notes && (
            <Dialog>
              <DialogTrigger className="w-full text-start">
                <Button variant="ghost" className="px-1">
                  <FileSliders />
                </Button>
              </DialogTrigger>
              <DialogContent className="min-h-4/5 rounded-sm">
                <div>
                  <DialogHeader>
                    <DialogTitle>Notas</DialogTitle>
                  </DialogHeader>
                  <div className="flex-1 h-full text-sm mt-6">{notes}</div>
                </div>
              </DialogContent>
            </Dialog>
          )}
          <Button variant="ghost" className="px-1" onClick={handleDelete}>
            <Trash2 />
          </Button>
        </div>
      </div>
      <div>
        <span className="font-medium text-sm">{title}</span>
        <span className="text-xs block">
          Começou em: {format(studiedAt, "dd - MMM - yyyy", { locale: ptBR })}
        </span>
      </div>
      <div className="mt-2">
        <div className="flex justify-between pb-0.5">
          <span className="text-xs text-zinc-600">Progresso da revisão</span>
          <span className="text-xs text-zinc-500">
            {reviewCycleNumber}/{reviewCycle.length}
          </span>
        </div>
        <Progress
          value={reviewCyclePercentage}
          className={cn(reviewCyclePercentage == 100 && "bg-emerald-200/90")}
        />
      </div>
    </div>
  );
};
