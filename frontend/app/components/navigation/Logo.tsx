import Link from "next/link";
import BrandMark from "@/app/components/mosaic/BrandMark";

export default function Logo() {
  return (
    <Link href="/books" className="flex items-center gap-3 rounded-[10px] text-lg font-bold tracking-tight">
      <BrandMark className="size-9" />
      Көкжиек
    </Link>
  );
}
