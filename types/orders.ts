// Захиалгын төрөл, статусууд (client, server хоёуланд).
import { isAimag, type DeliveryAddress } from "./users";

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

// Идэвхтэй дүүрэг/аймаг → хүргэлтийн төлбөр (₮), админ → Тохиргоо → Хүргэлт (md_delivery_fee). Байхгүй бол хүргэлт хаалттай.
// null = аймагт үнэ тавиагүй: унаанд тавьж өгнө, захиалгад 0₮ (унааны хөлсийг хүлээн авагч төлнө).
export type DeliveryFees = Partial<Record<string, number | null>>;
export const isDeliveryOpen = (fees: DeliveryFees, district: string) => fees[district] !== undefined;
export const deliveryChargeFor = (fees: DeliveryFees, district: string) => fees[district] ?? 0;
export const BUS_DELIVERY_NOTE = "Унаанд тавьж илгээнэ. Унааны хөлсийг хүлээж авахдаа жолоочид төлнө.";

// Аймгийн захиалгад төлбөр 0 бол унаагаар (аймагт 0₮ гэж тавихгүй — null болгоно).
export const isBusDelivery = (order: Pick<Order, "address" | "deliveryFee">) => isAimag(order.address.district) && !order.deliveryFee;

export function formatOrderAddress(address: Order["address"]) {
  const khoroo = address.khoroo && (isAimag(address.district) ? address.khoroo : `${address.khoroo}-р хороо`);
  return [address.district, khoroo, address.detail].filter(Boolean).join(", ");
}
