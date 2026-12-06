"use client";

import "leaflet/dist/leaflet.css";

import type { Map as LeafletMap, Marker } from "leaflet";
import { LocateFixed } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { GeoPoint } from "@/types/users";

const UB_CENTER: [number, number] = [47.9185, 106.9177];
const pinHtml =
  '<svg viewBox="0 0 24 32" width="28" height="36" style="filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))"><path d="M12 0C5.4 0 0 5.3 0 11.9 0 20.8 12 32 12 32s12-11.2 12-20.1C24 5.3 18.6 0 12 0z" fill="#a24456"/><circle cx="12" cy="12" r="4.5" fill="#fff"/></svg>';

// Газрын зураг (Leaflet + OpenStreetMap): дарж эсвэл чирж цэг тавина. AddressFields next/dynamic-аар (ssr: false) ачаална.
export function LocationPicker({ value, onChange }: { value: GeoPoint | null; onChange: (point: GeoPoint | null) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const placeRef = useRef<(point: GeoPoint, zoom?: number) => void>(() => {});
  const onChangeRef = useRef(onChange);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string>();

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((L) => {
      if (cancelled || !containerRef.current || mapRef.current) return;
      const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(value ? [value.lat, value.lng] : UB_CENTER, value ? 16 : 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const icon = L.divIcon({ className: "", html: pinHtml, iconSize: [28, 36], iconAnchor: [14, 36] });
      const emit = (latLng: { lat: number; lng: number }) => onChangeRef.current({ lat: latLng.lat, lng: latLng.lng });

      placeRef.current = (point, zoom) => {
        if (markerRef.current) markerRef.current.setLatLng(point);
        else {
          markerRef.current = L.marker(point, { icon, draggable: true }).addTo(map);
          markerRef.current.on("dragend", () => emit(markerRef.current!.getLatLng()));
        }
        if (zoom) map.flyTo(point, zoom, { duration: 0.6 });
      };
      if (value) placeRef.current(value);
      map.on("click", (event) => {
        placeRef.current(event.latlng);
        emit(event.latlng);
      });
      mapRef.current = map;
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Анхны утгаар нэг удаа үүсгэнэ; дараагийн өөрчлөлт газрын зургаас өөрөөс нь ирнэ.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locate = () => {
    if (!navigator.geolocation) {
      setLocateError("Таны хөтөч байршил тодорхойлохгүй байна.");
      return;
    }
    setLocating(true);
    setLocateError(undefined);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        placeRef.current(point, 17);
        onChangeRef.current(point);
      },
      () => {
        setLocating(false);
        setLocateError("Байршил тодорхойлж чадсангүй. Газрын зураг дээр дарж тэмдэглэнэ үү.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const clear = () => {
    markerRef.current?.remove();
    markerRef.current = null;
    onChangeRef.current(null);
  };

  return (
    <div>
      <div className="relative isolate overflow-hidden rounded-[12px] border border-[#eadfd5]">
        <div ref={containerRef} className="h-[220px] w-full bg-[#f6f1ec]" />
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="absolute right-2 top-2 z-[1000] inline-flex items-center gap-1.5 rounded-[10px] border border-[#eadfd5] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#2f2420] shadow-sm transition hover:border-[#6e4f45] disabled:opacity-60"
        >
          <LocateFixed aria-hidden className="size-3.5" />
          {locating ? "Хайж байна…" : "Миний байршил"}
        </button>
      </div>
      <div className="mt-1.5 flex items-start justify-between gap-3 text-[11px]">
        <span className={locateError ? "text-destructive" : "text-[#8a7a72]"}>
          {locateError ?? (value ? "Байршил тэмдэглэгдсэн" : "Газрын зураг дээр дарж хаягаа тэмдэглэнэ")}
        </span>
        {value ? (
          <button type="button" onClick={clear} className="shrink-0 font-medium text-[#a24456] hover:underline">
            Арилгах
          </button>
        ) : null}
      </div>
    </div>
  );
}
