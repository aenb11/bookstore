export type DemoOrder = {
  id: string;
  code: string;
  createdAt: string;
  status: "delivered";
  items: { title: string; quantity: number; price: number }[];
  total: number;
};

const STORAGE_KEY = "bookstore_demo_orders";

export function getDemoOrders(): DemoOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DemoOrder[]) : [];
  } catch {
    return [];
  }
}

export function addDemoOrder(
  lines: { book: { title: string; price: number }; quantity: number }[],
  total: number,
) {
  const existing = getDemoOrders();
  const newOrder: DemoOrder = {
    id: crypto.randomUUID(),
    code: `TS${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
    status: "delivered",
    items: lines.map((line) => ({
      title: line.book.title,
      quantity: line.quantity,
      price: line.book.price,
    })),
    total,
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([newOrder, ...existing]));
}