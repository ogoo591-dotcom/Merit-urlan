import "server-only";

import { formatShortDate } from "@/lib/format";
import * as colorRepo from "@/server/repository/catalog/color";
import * as productRepo from "@/server/repository/catalog/product";
import * as variantRepo from "@/server/repository/catalog/product-variant";
import * as fileRepo from "@/server/repository/file/file";
import { publicImageUrl } from "@/server/storage/images";
import * as orderRepo from "@/server/repository/order/order";
import * as orderItemRepo from "@/server/repository/order/order-item";
import * as statusHistoryRepo from "@/server/repository/order/order-status-history";
import * as deliveryFeeRepo from "@/server/repository/setting/delivery-fee";
import { transaction, type DbExecutor } from "@/server/repository/transaction";
import { fromUbDate, toUbDate } from "@/server/shared/date";
import { notifyCustomer } from "@/server/services/notifications/service";
import { variantLabel } from "@/types/catalog";
import { orderStatusLabel, type CartInput, type Order, type OrderLine, type OrderStatus } from "@/types/orders";

// Захиалга. Захиалга + төлбөрийг нэг transaction-д үүсгэх нь payments/service.ts → submitCheckout.

// Сагсыг одоогийн үнэ, үлдэгдэлтэй тулгана (төлбөрөөс өмнө, мөн захиалга үүсгэх transaction дотор дахин).
// Өнгөтэй бараа бол мөр нь хувилбартай байх ёстой, үлдэгдлийг хувилбараас шалгана.
export async function validateCart(cart: CartInput, db?: DbExecutor) {
  const ids = [...new Set(cart.map((entry) => entry.id))];
  const [products, images, variants, colors] = await Promise.all([
    productRepo.findProductsByIds(ids, db),
    fileRepo.listFilesByProductIds(ids, "PRODUCT_IMAGE", db),
    variantRepo.listVariantsByProductIds(ids, db),
    colorRepo.listColors(db),
  ]);
  const errors: string[] = [];
  const lines: OrderLine[] = [];

  for (const entry of cart) {
    const product = products.find((item) => item.id === entry.id);
    if (!product) {
      errors.push("Сагсанд байгаа зарим бараа зарагдахаа больсон байна.");
      continue;
    }
    const own = variants.filter((variant) => variant.productId === product.id);
    const variant = own.find((item) => item.id === entry.variantId);
    if (own.length && !variant) {
      errors.push(`"${product.name}" — өнгөө сонгоод сагсанд дахин нэмнэ үү.`);
      continue;
    }
    if (!own.length && entry.variantId) {
      errors.push(`"${product.name}" — өнгөний сонголт өөрчлөгдсөн байна. Сагсанд дахин нэмнэ үү.`);
      continue;
    }
    const color = variant ? colors.find((item) => item.id === variant.colorId) : undefined;
    const colorName = variant && color ? variantLabel({ colorName: color.name, number: variant.number ?? undefined }) : undefined;
    const label = colorName ? `${product.name} — ${colorName}` : product.name;
    const stock = variant ? variant.stock : product.stock;
    if (!Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > stock) {
      errors.push(stock === 0 ? `"${label}" дууссан байна.` : `"${label}" — хамгийн ихдээ ${stock} ширхэг захиалах боломжтой.`);
      continue;
    }
    lines.push({
      id: product.id,
      name: product.name,
      // Захиалгын түүхэнд бүтэн URL хуулна (bucket доторх замыг).
      image: publicImageUrl(images.find((image) => image.productId === product.id)?.path ?? "/Logo.png"),
      price: product.price,
      quantity: entry.quantity,
      madeToOrder: product.availability === "MADE_TO_ORDER",
      ...(product.leadDays !== null ? { leadDays: product.leadDays } : {}),
      ...(variant ? { variantId: variant.id, colorName } : {}),
    });
  }

  return { lines, total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0), errors };
}

// Үнэ, үлдэгдлийг дахин шалгаж захиалга үүсгээд үлдэгдэл хасна. Дуудагч transaction (tx) нээсэн байх ёстой.
export async function createOrder(
  input: { userId: string; customer: Order["customer"]; address: Order["address"]; cart: CartInput },
  tx: DbExecutor,
): Promise<Order> {
  const { lines, total: itemsTotal, errors } = await validateCart(input.cart, tx);
  if (errors.length || !lines.length) throw new Error(errors[0] ?? "Сагс хоосон байна.");
  const delivery = await deliveryFeeRepo.findActiveDeliveryFee(input.address.district, tx);
  if (!delivery) throw new Error("Энэ бүсэд хүргэлт одоогоор боломжгүй.");
  const deliveryFee = delivery.fee ?? 0;
  const total = itemsTotal + deliveryFee;

  const now = new Date();
  const leadDays = Math.max(0, ...lines.filter((line) => line.madeToOrder).map((line) => line.leadDays ?? 0));
  const readyBy = leadDays ? toUbDate(new Date(now.getTime() + leadDays * 86_400_000)) : null;
  const order = await orderRepo.insertOrder(
    {
      userId: input.userId,
      customerName: input.customer.name,
      customerPhone: input.customer.phone,
      addressDistrict: input.address.district,
      addressKhoroo: input.address.khoroo,
      addressDetail: input.address.detail,
      addressLat: input.address.location?.lat ?? null,
      addressLng: input.address.location?.lng ?? null,
      deliveryFee,
      total,
      status: "received",
      readyBy,
    },
    tx,
  );
  await orderItemRepo.insertOrderItems(
    lines.map((line) => ({
      orderId: order.id,
      productId: line.id,
      variantId: line.variantId ?? null,
      colorName: line.colorName ?? null,
      name: line.name,
      image: line.image,
      price: line.price,
      quantity: line.quantity,
      madeToOrder: line.madeToOrder,
      leadDays: line.leadDays ?? null,
    })),
    tx,
  );
  await statusHistoryRepo.insertStatusHistory({ orderId: order.id, status: "received" }, tx);
  // Зэрэг захиалгад үлдэгдэл хүрэлцэхгүй болвол бүх transaction буцна.
  for (const line of lines) {
    const label = line.colorName ? `${line.name} — ${line.colorName}` : line.name;
    if (line.variantId) {
      if (!(await variantRepo.decreaseVariantStock(line.variantId, line.quantity, tx))) throw new Error(`"${label}" үлдэгдэл хүрэлцэхгүй байна.`);
      await productRepo.syncStockFromVariants(line.id, tx);
    } else if (!(await productRepo.decreaseStock(line.id, line.quantity, tx))) {
      throw new Error(`"${label}" үлдэгдэл хүрэлцэхгүй байна.`);
    }
  }

  return {
    id: order.id,
    userId: order.userId,
    customer: input.customer,
    address: input.address,
    items: lines,
    deliveryFee,
    total,
    status: "received",
    history: [{ status: "received", at: order.createdAt.toISOString() }],
    payment: { provider: "bank_transfer", transactionId: "", status: "pending" },
    createdAt: order.createdAt.toISOString(),
    ...(readyBy ? { readyBy: fromUbDate(readyBy) } : {}),
  };
}

// Статус солигдох бүрд захиалагчид мэдэгдэл очно.
export async function updateOrderStatus(id: number, status: OrderStatus, changedBy: string | null = null) {
  const order = await transaction(async (tx) => {
    const found = await orderRepo.findOrder(id, tx);
    if (!found || found.status === status) return null;
    await statusHistoryRepo.insertStatusHistory({ orderId: id, status, changedBy }, tx);
    return orderRepo.updateOrder(id, { status }, tx);
  });
  if (order) {
    await notifyCustomer(order.userId, {
      message: `Таны захиалга #${order.id}: ${orderStatusLabel(status)}`,
      href: "/account/orders",
    });
  }
}

// Админ "Бэлэн болох огноо" сонгоход захиалагчид мэдэгдэнэ. readyBy нь ISO мөр.
export async function setOrderReadyDate(id: number, readyBy: string) {
  const order = await orderRepo.updateOrder(id, { readyBy: toUbDate(new Date(readyBy)) });
  if (order) {
    await notifyCustomer(order.userId, {
      message: `Таны захиалга #${order.id} ${formatShortDate(readyBy)}-нд бэлэн болно`,
      href: "/account/orders",
    });
  }
}
