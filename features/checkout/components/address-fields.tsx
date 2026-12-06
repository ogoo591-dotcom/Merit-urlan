"use client";

import { MessageCircle } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

import { DropdownSelect } from "@/components/common/dropdown-select";
import { FieldError } from "@/components/common/field-error";
import { MessengerConfirmDialog } from "@/components/common/messenger-confirm-dialog";
import { useSiteSettings } from "@/components/providers/site-settings-provider";
import { BUS_DELIVERY_NOTE, isDeliveryOpen, type DeliveryFees } from "@/types/orders";
import { chatUrl } from "@/types/settings";
import { addressRegion, aimags, cleanGeoPoint, districts, isAimag, type DeliveryAddress, type DeliveryRegion, type GeoPoint } from "@/types/users";

// Leaflet нь window шаарддаг тул зөвхөн хөтөчид, хаягийн хэсэг гарах үед ачаална.
const LocationPicker = dynamic(() => import("./location-picker").then((mod) => mod.LocationPicker), {
  ssr: false,
  loading: () => <div className="h-[220px] animate-pulse rounded-[12px] bg-[#f6f1ec]" />,
});

const inputClass =
  "w-full rounded-[12px] border border-[#eadfd5] bg-white px-3.5 py-2.5 text-[12px] text-[#2f2420] outline-none transition focus:border-[#6e4f45] aria-invalid:border-destructive";
const labelClass = "mb-1.5 block text-[11px] font-medium text-[#4a3b35]";
const regions: Array<{ value: DeliveryRegion; label: string }> = [
  { value: "ub", label: "Улаанбаатар" },
  { value: "countryside", label: "Орон нутаг" },
];

export function readAddressFields(formData: FormData): DeliveryAddress {
  return {
    district: String(formData.get("district") ?? "").trim(),
    khoroo: String(formData.get("khoroo") ?? "").trim(),
    detail: String(formData.get("detail") ?? "").trim(),
    location: cleanGeoPoint({ lat: formData.get("lat"), lng: formData.get("lng") }),
  };
}

// district = УБ-ын дүүрэг, aimag = орон нутгийн аймаг; хоёр бүсийн сонголт тус тусдаа хадгалагдана.
export type AddressState = { region: DeliveryRegion; district: string; aimag: string; location: GeoPoint | null };

export const initialAddressState = (value: DeliveryAddress | null): AddressState => {
  const region = addressRegion(value);
  const district = value?.district ?? "";
  return {
    region,
    district: region === "ub" ? district : "",
    aimag: isAimag(district) ? district : "",
    location: region === "ub" ? (value?.location ?? null) : null,
  };
};

// Хүргэлтийн төлбөр тооцох бүс: сонгосон таб дахь дүүрэг эсвэл аймаг.
export const selectedArea = (state: AddressState) => (state.region === "ub" ? state.district : state.aimag);

function DeliveryClosedNotice({ text }: { text: string }) {
  const [chatOpen, setChatOpen] = useState(false);
  const hasChat = Boolean(chatUrl(useSiteSettings()));
  return (
    <div className="rounded-[12px] border border-[#eadfd5] bg-white px-4 py-3.5 text-[12px] text-[#4a3b35]">
      <p>{text}</p>
      {hasChat ? (
        <button type="button" onClick={() => setChatOpen(true)} className="mt-2.5 inline-flex items-center gap-1.5 font-medium text-[#a24456] hover:underline">
          <MessageCircle aria-hidden className="size-3.5" />
          Чатаар холбогдох
        </button>
      ) : null}
      {chatOpen ? <MessengerConfirmDialog onClose={() => setChatOpen(false)} /> : null}
    </div>
  );
}

// errors: useFormValidation-ийн алдаа (профайл) эсвэл checkout-ийн location. required=false бол хаяг заавал биш.
// УБ / Орон нутаг тус бүр fieldset-тэй (ижил name); идэвхгүй нь disabled тул илгээгдэхгүй, бичсэн утга хадгалагдана.
export function AddressFields({
  value,
  idPrefix,
  required = true,
  errors = {},
  onChange,
  deliveryFees,
}: {
  value: DeliveryAddress | null;
  idPrefix: string;
  required?: boolean;
  errors?: Record<string, string>;
  onChange?: (state: AddressState) => void;
  deliveryFees: DeliveryFees;
}) {
  const [state, setState] = useState(() => initialAddressState(value));
  const { region, district, aimag, location } = state;
  // Заавал биш (профайл) үед сонголтоо арилгаж болно. Checkout дүүргийг submitInfo-д шалгана.
  const toOptions = (list: string[]) => [...(required ? [] : [{ value: "", label: "Сонгох" }]), ...list.map((item) => ({ value: item, label: item }))];
  const ubValue = value && !isAimag(value.district) ? value : null;
  const aimagValue = value && isAimag(value.district) ? value : null;

  const update = (patch: Partial<AddressState>) => {
    const next = { ...state, ...patch };
    setState(next);
    onChange?.(next);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {regions.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={region === item.value}
            onClick={() => update({ region: item.value })}
            className={`rounded-[12px] border px-3 py-2.5 text-[12px] font-medium transition ${
              region === item.value
                ? "border-[#a24456] bg-[#f7e9ec] text-[#a24456]"
                : "border-[#eadfd5] bg-white text-[#4a3b35] hover:border-[#6e4f45]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <fieldset disabled={region !== "ub"} hidden={region !== "ub"} className="space-y-3">
        <div className="grid grid-cols-[1.4fr_1fr] gap-3">
          <div>
            <span id={`${idPrefix}-district-label`} className={labelClass}>Дүүрэг</span>
            <DropdownSelect
              name="district"
              value={district}
              onChange={(next) => update({ district: next })}
              options={toOptions(districts)}
              invalid={!!errors.district}
              aria-labelledby={`${idPrefix}-district-label`}
              className={inputClass}
            />
            <FieldError message={errors.district} />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-khoroo`} className={labelClass}>Хороо</label>
            <input id={`${idPrefix}-khoroo`} name="khoroo" inputMode="numeric" placeholder="11" defaultValue={ubValue?.khoroo} className={inputClass} />
          </div>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-detail`} className={labelClass}>Байр, орц, давхар, тоот</label>
          <textarea
            id={`${idPrefix}-detail`}
            name="detail"
            required={required}
            aria-invalid={!!errors.detail}
            rows={2}
            placeholder="Жишээ: 32-р байр, 2-р орц, 5 давхар, 18 тоот"
            defaultValue={ubValue?.detail}
            className={inputClass}
          />
          <FieldError message={errors.detail} />
        </div>
        {district && !isDeliveryOpen(deliveryFees, district) ? <DeliveryClosedNotice text="Энэ дүүрэгт хүргэлт удахгүй нэмэгдэнэ." /> : null}
        <div>
          <span className={labelClass}>Байршил</span>
          <input type="hidden" name="lat" value={location?.lat ?? ""} />
          <input type="hidden" name="lng" value={location?.lng ?? ""} />
          {region === "ub" ? <LocationPicker value={location} onChange={(next) => update({ location: next })} /> : null}
          <FieldError message={errors.location} />
        </div>
      </fieldset>

      <fieldset disabled={region !== "countryside"} hidden={region !== "countryside"} className="space-y-3">
        <div className="grid grid-cols-[1.4fr_1fr] gap-3">
          <div>
            <span id={`${idPrefix}-aimag-label`} className={labelClass}>Аймаг</span>
            <DropdownSelect
              name="district"
              value={aimag}
              onChange={(next) => update({ aimag: next })}
              options={toOptions(aimags)}
              invalid={!!errors.district}
              aria-labelledby={`${idPrefix}-aimag-label`}
              className={inputClass}
            />
            <FieldError message={errors.district} />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-soum`} className={labelClass}>Сум, хот</label>
            <input id={`${idPrefix}-soum`} name="khoroo" placeholder="Эрдэнэт" defaultValue={aimagValue?.khoroo} className={inputClass} />
          </div>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-countryside-detail`} className={labelClass}>Хаяг</label>
          <textarea
            id={`${idPrefix}-countryside-detail`}
            name="detail"
            required={required}
            aria-invalid={!!errors.detail}
            rows={2}
            placeholder="Жишээ: 5-р баг, 12-р байр, 3 тоот"
            defaultValue={aimagValue?.detail}
            className={inputClass}
          />
          <FieldError message={errors.detail} />
        </div>
        {aimag && !isDeliveryOpen(deliveryFees, aimag) ? <DeliveryClosedNotice text="Энэ аймагт хүргэлт удахгүй нэмэгдэнэ." /> : null}
        {aimag && deliveryFees[aimag] === null ? (
          <p className="rounded-[12px] bg-[#fdf6e6] px-4 py-3 text-[12px] leading-relaxed text-[#7a5200]">{BUS_DELIVERY_NOTE}</p>
        ) : null}
      </fieldset>
    </div>
  );
}
