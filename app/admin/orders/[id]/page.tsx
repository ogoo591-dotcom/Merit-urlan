import { CalendarClock, MapPin, Phone, StickyNote } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OrderStatusPanel, ReadyDateForm } from "@/features/admin/components/order-status-panel";
import { PageHeader, StatusPill, cardClass } from "@/features/admin/components/ui";
import { requireAdmin } from "@/server/auth";
import { getOrder } from "@/server/services/orders/queries";
import { formatDateTime, formatPrice } from "@/lib/format";
import { cartLineKey, formatOrderAddress, orderStatusLabel, orderStatusTone } from "@/types/orders";
import { googleMapsUrl } from "@/types/users";

const dateInputValue = (iso?: string) =>
  iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(new Date(iso)) : "";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const order = await getOrder(Number((await params).id));
  if (!order) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Захиалга #${order.id}`}
        description={formatDateTime(order.createdAt)}
        action={<StatusPill className={orderStatusTone[order.status]}>{orderStatusLabel(order.status)}</StatusPill>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className={cardClass}>
            <h2 className="text-[14px] font-semibold">Бараанууд</h2>
            <ul className="mt-3 divide-y divide-border">
              {order.items.map((line, index) => (
                <li key={`${cartLineKey(line.id, line.variantId)}-${index}`} className="flex items-center gap-4 py-3">
                  <Image src={line.image} alt="" width={48} height={48} className="size-12 rounded-lg bg-muted object-contain" />
                  <div className="min-w-0 flex-1 text-[12px]">
                    {line.name}
                    {line.colorName ? <span className="text-muted-foreground"> — {line.colorName}</span> : null}
                    {line.madeToOrder ? (
                      <span className="ml-2 rounded-full bg-[#fdf1d6] px-2 py-0.5 text-[10px] font-semibold text-[#8a5a00]">
                        Захиалгаар · {line.leadDays} хоног
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    {line.quantity} × {formatPrice(line.price)}
                  </p>
                </li>
              ))}
            </ul>
            {order.deliveryFee ? (
              <div className="mt-3 flex justify-between border-t border-border pt-4 text-[12px]">
                <span className="text-muted-foreground">Хүргэлт</span>
                <span>{formatPrice(order.deliveryFee)}</span>
              </div>
            ) : null}
            <div className="mt-3 flex justify-between border-t border-border pt-4 text-[13px]">
              <span className="text-muted-foreground">
                Нийт ({order.payment.provider === "qpay" ? "QPay" : "Дансаар"} · {order.payment.transactionId}
                {order.payment.status === "pending" ? (
                  <>
                    {" · "}
                    <Link href={`/admin/payments?q=${encodeURIComponent(order.payment.transactionId)}`} className="font-semibold text-[#9a6412] underline">
                      төлбөр шалгах
                    </Link>
                  </>
                ) : order.payment.status === "rejected" ? (
                  <b className="text-destructive"> · төлбөр татгалзсан</b>
                ) : null}
                )
              </span>
              <strong>{formatPrice(order.total)}</strong>
            </div>
          </section>

          <section className={cardClass}>
            <h2 className="text-[14px] font-semibold">Захиалагч</h2>
            <dl className="mt-4 space-y-3 text-[12px]">
              <div className="flex gap-3">
                <Phone aria-hidden className="size-4 shrink-0 text-primary" />
                <div>
                  <dt className="sr-only">Утас</dt>
                  <dd>
                    {order.customer.name} ·{" "}
                    <a href={`tel:${order.customer.phone.replace(/\s/g, "")}`} className="font-medium text-primary hover:underline">
                      {order.customer.phone}
                    </a>
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <MapPin aria-hidden className="size-4 shrink-0 text-primary" />
                <div>
                  <dt className="sr-only">Хаяг</dt>
                  <dd>{formatOrderAddress(order.address)}</dd>
                  {order.address.location ? (
                    <dd className="mt-1">
                      <a
                        href={googleMapsUrl(order.address.location)}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-primary hover:underline"
                      >
                        Газрын зураг дээр харах
                      </a>
                    </dd>
                  ) : null}
                </div>
              </div>
              {order.note ? (
                <div className="flex gap-3">
                  <StickyNote aria-hidden className="size-4 shrink-0 text-primary" />
                  <div>
                    <dt className="sr-only">Тэмдэглэл</dt>
                    <dd className="whitespace-pre-line">{order.note}</dd>
                  </div>
                </div>
              ) : null}
            </dl>
          </section>
        </div>

        <div className="space-y-6">
          <section className={cardClass}>
            <h2 className="text-[14px] font-semibold">Төлөв</h2>
            <OrderStatusPanel order={order} />
          </section>

          <section className={cardClass}>
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <CalendarClock aria-hidden className="size-4 text-primary" /> Бэлэн болох огноо
            </h2>
            <ReadyDateForm orderId={order.id} value={dateInputValue(order.readyBy)} />
          </section>
        </div>
      </div>
    </div>
  );
}
