"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartProduct = {
  id: string;
  name_fr: string;
  name_ar: string;
  price: number;
  image_url: string | null;
  stock: number;
};

type CartLine = { product: CartProduct; quantity: number };
type CartContextValue = {
  items: CartLine[];
  count: number;
  subtotal: number;
  add: (product: CartProduct) => void;
  remove: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCartProduct(value: unknown): value is CartProduct {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.name_fr === "string" &&
    typeof value.name_ar === "string" &&
    typeof value.price === "number" &&
    (typeof value.image_url === "string" || value.image_url === null) &&
    typeof value.stock === "number"
  );
}

function restoreCart(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((line): CartLine[] => {
    if (!isRecord(line) || !isCartProduct(line.product)) return [];
    if (
      typeof line.quantity !== "number" ||
      !Number.isSafeInteger(line.quantity) ||
      line.quantity < 1
    ) {
      return [];
    }

    return [
      {
        product: line.product,
        quantity: Math.min(line.quantity, line.product.stock),
      },
    ].filter((item) => item.quantity > 0);
  });
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = localStorage.getItem("abs-cart");
      if (stored) {
        try {
          setItems(restoreCart(JSON.parse(stored)));
        } catch {
          localStorage.removeItem("abs-cart");
        }
      }

      setReady(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem("abs-cart", JSON.stringify(items));
  }, [items, ready]);

  const add = useCallback((product: CartProduct) => {
    setItems((current: CartLine[]) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) {
        return current.map((line) =>
          line.product.id === product.id
            ? { ...line, product, quantity: Math.min(line.quantity + 1, product.stock) }
            : line,
        );
      }
      return product.stock > 0 ? [...current, { product, quantity: 1 }] : current;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setItems((current: CartLine[]) => current.filter((line) => line.product.id !== id));
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setItems((current: CartLine[]) =>
      current.map((line) =>
        line.product.id === id
          ? { ...line, quantity: Math.max(1, Math.min(quantity, line.product.stock)) }
          : line,
      ),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: items.reduce((sum, line) => sum + line.product.price * line.quantity, 0),
      add,
      remove,
      setQuantity,
      clear,
    }),
    [items, add, remove, setQuantity, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
