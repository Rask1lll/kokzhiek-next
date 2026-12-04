import type { WidgetData } from "@/entities/block";

export type BannerFontSize = "sm" | "base" | "lg" | "xl" | "2xl" | "3xl";

export type BannerData = {
  text: string;
  bgColor: string;
  textColor: string;
  fontSize: BannerFontSize;
  height: number;
  bgImage?: string;
};

export function readBanner(data: WidgetData | undefined): BannerData {
  const banner = (data ?? {}) as Partial<BannerData>;
  return {
    text: banner.text || "",
    bgColor: banner.bgColor || "#1e40af",
    textColor: banner.textColor || "#ffffff",
    fontSize: banner.fontSize || "2xl",
    height: banner.height || 200,
    bgImage: banner.bgImage || undefined,
  };
}
