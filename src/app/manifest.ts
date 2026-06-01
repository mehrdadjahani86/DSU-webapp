import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "دانشگاه دیجیتال",
    short_name: "دانشگاه دیجیتال",
    description:
      "مسیر یادگیری دیجیتال مارکتینگ شخصی‌سازی‌شده با هوش مصنوعی.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#f4ac45",
    dir: "rtl",
    lang: "fa",
    icons: [],
  };
}
