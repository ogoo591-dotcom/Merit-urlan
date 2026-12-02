import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ТҮР: сургалт, схемийн зураг/PDF server action-аар upload хийдэг. Барааны зураг Storage-д шууд (энд хамаарахгүй).
  experimental: {
    serverActions: { bodySizeLimit: "30mb" },
  },
  // Схемийн PDF-үүд private/ дотор (public биш) — татах route-ийн serverless bundle-д оруулна.
  outputFileTracingIncludes: {
    "/api/patterns/[id]/download": ["./private/patterns/**/*"],
  },
  // Хуучин дэлгүүрийн хаягууд шинэ /handmade, /materials хуудас руу шилжинэ (id нь хуучин slug-тай ижил).
  async redirects() {
    return [
      // "Миний сан" нь "Миний захиалгууд" дотор нэгдсэн.
      { source: "/library", destination: "/account/orders", permanent: false },
      { source: "/free-tutorials", destination: "/patterns?access=free", permanent: false },
      { source: "/shop", destination: "/handmade", permanent: false },
      { source: "/shop/finished", destination: "/handmade", permanent: false },
      { source: "/shop/supplies", destination: "/materials", permanent: false },
      { source: "/shop/finished/:id", destination: "/handmade/:id", permanent: false },
      // /products → /handmade. Цэгтэй зам (public/products/*.webp зураг) redirect хийгдэхгүй.
      { source: "/products", destination: "/handmade", permanent: true },
      { source: "/products/:id([^.]+)", destination: "/handmade/:id", permanent: true },
      { source: "/shop/supplies/:id", destination: "/materials/:id", permanent: false },
    ];
  },
  images: {
    // Админаас оруулсан зургууд Supabase Storage-ийн media bucket-д.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
};

export default nextConfig;
