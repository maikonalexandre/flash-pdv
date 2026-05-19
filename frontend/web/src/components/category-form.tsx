import z from "zod";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel } from "./ui/form";
import { Button } from "./ui/button";

const newCategorySchema = z.object({
  title: z.string().min(3).max(100),
});

type newCategoryType = z.infer<typeof newCategorySchema>;

export const CategoryFormDialog = () => {
  const form = useForm({
    resolver: zodResolver(newCategorySchema),
    defaultValues: { title: "" },
  });

  const onSubmit = (v: newCategoryType) => {
    console.log("OPAMMM", v.title);
  };

  return (
    <Dialog>
      <form>
        <DialogTrigger>
          <span className="text-sky-700 text-xs italic hover:text-sky-500">
            Criar nova categoria
          </span>
        </DialogTrigger>
        <DialogContent className="sm:max-w-106.25">
          <DialogHeader>
            <DialogTitle>Criar nova categoria</DialogTitle>
            {/* <DialogDescription>
              Make changes to your profile here. Click save when you&apos;re
              done.
            </DialogDescription> */}
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6 w-full"
            >
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome*</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: geografia" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancelar</Button>
                </DialogClose>
                <Button type="submit">Salvar</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </form>
    </Dialog>
  );
};
