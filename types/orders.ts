// Захиалгын төрөл, статусууд (client, server хоёуланд).
import type { DeliveryAddress } from "./users";

export const orderStatuses = [
  { key: "received", label: "Хүлээн авсан" },
  { key: "in_progress", label: "Хийгдэж байна" },
  { key: "ready", label: "Бэлэн" },
  { key: "shipping", label: "Хүргэлтэнд гарсан" },
  { key: "delivered", label: "Хүргэгдсэн" },
] as const;

export type OrderStatus = (typeof orderStatuses)[number]["key"];

// Админы захиалгын хүснэгтийн эрэмбэлэх баганууд.
export const adminOrderSorts = ["createdAt", "total"] as const;
export type AdminOrderSort = (typeof adminOrderSorts)[number];

export const orderStatusLabel = (status: OrderStatus) => orderStatuses.find((item) => item.key === status)?.label ?? status;

export const orderStatusTone: Record<OrderStatus, string> = {
  received: "bg-[#fdf0dc] text-[#9a6412]",
  in_progress: "bg-[#e6eefb] text-[#2f5ea8]",
  ready: "bg-[#efe6fb] text-[#6b3fa8]",
  shipping: "bg-[#e3f4f4] text-[#1f6f72]",
  delivered: "bg-[#e3f2e6] text-[#2e7a43]",
};

export type OrderLine = {
  id: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  madeToOrder: boolean;
  leadDays?: number;
  // Өнгөтэй материал: хувилбар ба өнгөний нэр («Ногоон #55»).
  variantId?: string;
  colorName?: string;
};

export type Order = {
  id: number;
  userId: string;
  customer: { name: string; phone: string };
  address: DeliveryAddress;
  note: string;
  items: OrderLine[];
  // total = барааны дүн + deliveryFee.
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  history: Array<{ status: OrderStatus; at: string }>;
  // status байхгүй (хуучин захиалга) бол төлөгдсөн гэж үзнэ. "pending": админ шилжүүлгийг шалгаж байна.
  payment: { provider: "qpay" | "bank_transfer"; transactionId: string; status?: "pending" | "paid" | "rejected" };
  createdAt: string;
  // Захиалгаар хийх бараа байвал тооцсон, эсвэл админы сонгосон бэлэн болох огноо.
  readyBy?: string;
};

export type CartInput = Array<{ id: string; variantId?: string; quantity: number }>;
// Сагсны мөрийн түлхүүр: нэг барааны өөр өнгө тусдаа мөр.
export const cartLineKey = (id: string, variantId?: string) => (variantId ? `${id}:${variantId}` : id);

// Улаанбаатарын хүргэлтийн төлбөр дүүргээр (₮). Жагсаалтад байхгүй дүүрэгт (Налайх, Багануур, Багахангай) хүргэлт түр хаалттай.
const deliveryFees: Partial<Record<string, number>> = {
  Сүхбаатар: 8000,
  Чингэлтэй: 8000,
  Баянгол: 8000,
  Баянзүрх: 10000,
  "Хан-Уул": 10000,
  Сонгинохайрхан: 12000,
};
export const deliveryFeeFor = (district: string): number | null => deliveryFees[district] ?? null;

export function formatOrderAddress(address: Order["address"]) {
  return [address.district, address.khoroo && `${address.khoroo}-р хороо`, address.detail].filter(Boolean).join(", ");
}
