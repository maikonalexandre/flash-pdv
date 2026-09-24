import axios from "axios";
import {
  Banknote,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Receipt,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Order, PaymentMethod } from "@/_types/order";
import type { Product } from "@/_types/product";
import { OrderService } from "@/api/order-service";
import {
  buildCartItemKey,
  type CartItem,
} from "@/components/add-product-modal";
import { ProductCategoryFilter } from "@/components/product-category-filter";
import { ProductComplementsForm } from "@/components/product-complements-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { useCategories } from "@/hooks/api/useCategories";
import { useProducts } from "@/hooks/api/useProducts";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { toDecimalCurrency } from "@/utils/currency";

const cartItemTotal = (item: CartItem) =>
  (item.unitPrice + item.options.reduce((sum, o) => sum + o.price, 0)) *
  item.amount;

const PAYMENT_METHODS: {
  value: PaymentMethod;
  label: string;
  icon: typeof Banknote;
}[] = [
  { value: "PIX", label: "Pix", icon: QrCode },
  { value: "DINHEIRO", label: "Dinheiro", icon: Banknote },
  { value: "CARTAO_CREDITO", label: "Cartão de crédito", icon: CreditCard },
  { value: "CARTAO_DEBITO", label: "Cartão de débito", icon: CreditCard },
];

const formatCentsToBRL = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const CurrencyInput = ({
  value,
  onChange,
}: {
  value: number;
  onChange: (cents: number) => void;
}) => (
  <InputGroup>
    <InputGroupAddon>
      <InputGroupText>R$</InputGroupText>
    </InputGroupAddon>
    <InputGroupInput
      type="text"
      inputMode="numeric"
      value={formatCentsToBRL(value)}
      onChange={(e) => {
        const digitsOnly = e.target.value.replace(/\D/g, "");
        onChange(digitsOnly ? Number.parseInt(digitsOnly, 10) : 0);
      }}
    />
  </InputGroup>
);

export const Ticket = () => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [categoryId, setCategoryId] = useState<string | undefined>(undefined);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("PIX");
  const [amountReceived, setAmountReceived] = useState(0);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  // Set once the backend order is created for this sale; kept around across a
  // failed close so a retry re-closes the same order instead of creating a
  // duplicate. While set, the cart is frozen — its items are what the
  // created order was billed with, so local edits would desync the total.
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);

  const debouncedSetSearch = useDebounce(() => setSearch(searchInput), 400);

  const categories = useCategories(true);
  const products = useProducts({ categoryId, name: search, enabled: true });

  const cartLocked = pendingOrder !== null;
  const cartTotal = cart.reduce((sum, item) => sum + cartItemTotal(item), 0);
  const saleTotal = pendingOrder?.total_price ?? cartTotal;
  const change = paymentMethod === "DINHEIRO" ? amountReceived - saleTotal : 0;

  // Sums every cart line for a product (regardless of options/notes), so the
  // badge reflects the total units of that product in the cart.
  const cartQuantityByProduct = cart.reduce<Record<string, number>>(
    (map, item) => {
      map[item.productId] = (map[item.productId] ?? 0) + item.amount;
      return map;
    },
    {},
  );

  // Merges into a matching cart line (same product + notes + options) instead
  // of adding a duplicate one, so a quick add and a customized add of the
  // same combination land on a single line.
  const addToCart = (item: CartItem) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex((c) => c.key === item.key);
      if (existingIndex === -1) return [...prev, item];
      const next = [...prev];
      next[existingIndex] = {
        ...next[existingIndex],
        amount: next[existingIndex].amount + item.amount,
      };
      return next;
    });
  };

  const handleQuickAddProduct = (product: Product) => {
    if (cartLocked) return;
    addToCart({
      key: buildCartItemKey(product.id, undefined, []),
      productId: product.id,
      name: product.name,
      description: product.description,
      unitPrice: product.price,
      amount: 1,
      notes: undefined,
      options: [],
    });
  };

  const handleOpenComplements = (product: Product) => {
    if (cartLocked) return;
    setSelectedProduct(product);
  };

  const handleConfirmComplements = (selection: {
    amount: number;
    notes: string;
    options: { id: string; name: string; price: number }[];
  }) => {
    if (!selectedProduct) return;

    const notes = selection.notes.trim();

    addToCart({
      key: buildCartItemKey(selectedProduct.id, notes, selection.options),
      productId: selectedProduct.id,
      name: selectedProduct.name,
      description: selectedProduct.description,
      unitPrice: selectedProduct.price,
      amount: selection.amount,
      notes: notes || undefined,
      options: selection.options,
    });

    setSelectedProduct(null);
  };

  const handleIncrementCartItem = (key: string) => {
    if (cartLocked) return;
    setCart((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, amount: item.amount + 1 } : item,
      ),
    );
  };

  const handleDecrementCartItem = (key: string) => {
    if (cartLocked) return;
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, amount: item.amount - 1 } : item,
        )
        .filter((item) => item.amount > 0),
    );
  };

  const handleRemoveCartItem = (key: string) => {
    if (cartLocked) return;
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const resetAfterSale = () => {
    setCart([]);
    setPendingOrder(null);
    setPaymentMethod("PIX");
    setAmountReceived(0);
  };

  const handleCancelPurchase = async () => {
    if (!pendingOrder) {
      resetAfterSale();
      return;
    }

    setIsCancelling(true);
    try {
      await OrderService.cancelOrder(pendingOrder.id);
      resetAfterSale();
    } catch (error) {
      console.error("Failed to cancel pending ticket order", error);
      toast.error("Erro ao cancelar o pedido pendente, tente novamente");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleConfirmPayment = async () => {
    setIsSubmittingPayment(true);
    try {
      let order = pendingOrder;

      if (!order) {
        const created = await OrderService.createOrder({
          type: "BALCAO",
          priority: "NORMAL",
          service_tax: 0,
          products: cart.map((item) => ({
            id: item.productId,
            name: item.name,
            price: item.unitPrice,
            amount: item.amount,
            description: item.description,
            notes: item.notes ?? "",
            options: item.options,
          })),
        });

        order = created.data;
        setPendingOrder(order);
      }

      await OrderService.closeOrder(order.id, {
        payments: [
          {
            method: paymentMethod,
            amount: order.total_price,
            amount_received:
              paymentMethod === "DINHEIRO" ? amountReceived : undefined,
          },
        ],
      });

      toast.success("Venda finalizada!");
      resetAfterSale();
    } catch (error) {
      console.error(error);
      if (axios.isAxiosError(error)) {
        toast.error("Erro ao fechar a venda", {
          description: error.response?.data?.message,
        });
      } else {
        toast.error("Erro ao fechar a venda");
      }
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  return (
    <div className="h-full flex overflow-x-hidden bg-neutral-50">
      <div className="w-1/2 min-w-0 p-4 flex flex-col">
        <div className="flex items-center gap-2 bg-white shadow rounded-lg px-3 py-2.5 shrink-0">
          <Search size={16} className="text-zinc-400" />
          <input
            placeholder="Buscar produto..."
            className="bg-transparent border-none focus:outline-none text-sm w-full"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              debouncedSetSearch();
            }}
          />
        </div>

        <div className="mt-6 shrink-0">
          <ProductCategoryFilter
            categories={categories.data?.data ?? []}
            selectedCategoryId={categoryId}
            onSelect={setCategoryId}
          />
        </div>

        <div className="mt-1 grid grid-cols-2 md:grid-cols-3 gap-3 overflow-y-auto flex-1 min-h-0 content-start pr-1 pb-1">
          {products.data?.data.map((product) => {
            const quantityInCart = cartQuantityByProduct[product.id] ?? 0;
            return (
              <button
                key={product.id}
                type="button"
                disabled={cartLocked}
                onClick={() => handleQuickAddProduct(product)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  handleOpenComplements(product);
                }}
                title="Clique para adicionar 1 unidade — clique com o botão direito para escolher complementos"
                className="relative text-left rounded-lg border bg-white p-3 shadow-sm hover:border-zinc-200 hover:shadow disabled:opacity-50 disabled:pointer-events-none"
              >
                {quantityInCart > 0 && (
                  <span className="absolute top-2 right-2 flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-blue-500 text-white text-xs font-semibold">
                    {quantityInCart}
                  </span>
                )}
                <p className="font-medium text-zinc-800 pr-5">{product.name}</p>
                <p className="text-sm text-zinc-500">
                  {toDecimalCurrency(product.price)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-1/2 min-w-0 p-4">
        <div className="bg-white rounded-xl shadow-lg h-[95%] min-w-0 flex flex-col p-4">
          <div className="shrink-0 flex items-center justify-between pb-4 border-b border-zinc-100">
            <span className="flex items-center gap-2 font-medium text-zinc-800">
              <ShoppingCart size={16} className="text-zinc-500" />
              Carrinho
            </span>
            <span className="text-lg font-semibold text-zinc-800">
              {toDecimalCurrency(saleTotal)}
            </span>
          </div>

          {cartLocked && (
            <div className="shrink-0 mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              Pagamento pendente de confirmação para este pedido. O carrinho
              está travado até confirmar ou cancelar a venda.
            </div>
          )}

          <div className="mt-3 flex-1 min-h-0 overflow-y-auto flex flex-col gap-4">
            {cart.length ? (
              <div className="rounded-lg bg-zinc-50 p-3">
                <div className="divide-y divide-zinc-200/70">
                  {cart.map((item) => (
                    <div key={item.key} className="py-2">
                      <div className="flex items-center gap-2 text-zinc-700">
                        <span className="flex-1 min-w-0 font-medium truncate">
                          {item.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            disabled={cartLocked}
                            onClick={() => handleDecrementCartItem(item.key)}
                          >
                            <Minus size={12} />
                          </Button>
                          <span className="w-4 text-center text-sm">
                            {item.amount}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            disabled={cartLocked}
                            onClick={() => handleIncrementCartItem(item.key)}
                          >
                            <Plus size={12} />
                          </Button>
                        </div>
                        <span className="w-16 text-right font-medium">
                          {toDecimalCurrency(cartItemTotal(item))}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="text-zinc-400 hover:text-destructive"
                          disabled={cartLocked}
                          onClick={() => handleRemoveCartItem(item.key)}
                        >
                          <X size={12} />
                        </Button>
                      </div>
                      {item.options.map((op) => (
                        <div
                          key={op.id}
                          className="flex items-center gap-2 pl-1 text-xs text-zinc-400"
                        >
                          - {op.name}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center gap-1 text-zinc-300">
                <ShoppingCart size={28} />
                <p className="text-sm text-zinc-400">
                  Nenhum item adicionado ainda
                </p>
              </div>
            )}

            {cart.length > 0 && (
              <>
                <div>
                  <p className="text-sm font-medium text-zinc-700 mb-1.5">
                    Forma de pagamento
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {PAYMENT_METHODS.map((m) => {
                      const selected = paymentMethod === m.value;
                      return (
                        <button
                          key={m.value}
                          type="button"
                          disabled={cartLocked}
                          onClick={() => setPaymentMethod(m.value)}
                          className={cn(
                            "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none",
                            selected
                              ? "bg-blue-500 border-blue-500 text-white"
                              : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300",
                          )}
                        >
                          <m.icon
                            size={16}
                            className={
                              selected ? "text-white" : "text-zinc-500"
                            }
                          />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {paymentMethod === "DINHEIRO" && (
                  <div>
                    <p className="text-sm font-medium text-zinc-700 mb-1.5">
                      Valor recebido
                    </p>
                    <CurrencyInput
                      value={amountReceived}
                      onChange={setAmountReceived}
                    />
                    {amountReceived > 0 && (
                      <p
                        className={`mt-1.5 text-xs ${change >= 0 ? "text-emerald-600" : "text-amber-600"}`}
                      >
                        {change >= 0
                          ? `Troco: ${toDecimalCurrency(change)}`
                          : `Faltam ${toDecimalCurrency(-change)}`}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="shrink-0 mt-4 flex gap-2">
            <Button
              type="button"
              className="flex-1 gap-2"
              disabled={
                !cart.length ||
                isSubmittingPayment ||
                (paymentMethod === "DINHEIRO" && change < 0)
              }
              onClick={handleConfirmPayment}
            >
              <Receipt size={16} />
              Fechar conta
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="flex-1 gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
              disabled={
                (!cart.length && !pendingOrder) ||
                isCancelling ||
                isSubmittingPayment
              }
              onClick={handleCancelPurchase}
            >
              <Trash2 size={16} />
              Cancelar compra
            </Button>
          </div>
        </div>
      </div>

      <Dialog
        open={!!selectedProduct}
        onOpenChange={(open) => {
          if (!open) setSelectedProduct(null);
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
          {selectedProduct && (
            <>
              <DialogHeader>
                <DialogTitle>Complementos</DialogTitle>
                <DialogDescription>
                  Selecione os complementos e a quantidade.
                </DialogDescription>
              </DialogHeader>
              <div className="flex-1 min-h-0 flex flex-col">
                <ProductComplementsForm
                  product={selectedProduct}
                  onCancel={() => setSelectedProduct(null)}
                  onConfirm={handleConfirmComplements}
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
