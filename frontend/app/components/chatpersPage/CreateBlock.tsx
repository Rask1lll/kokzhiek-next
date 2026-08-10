import { useTranslations } from "next-intl";
import { PiPlus } from "react-icons/pi";

export default function CreateBlock({ onClick }: { onClick: () => void }) {
  const t = useTranslations("chapterEditor");
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-6 flex min-h-20 w-full items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 text-base font-semibold text-blue-700 transition-colors hover:border-blue-700 hover:bg-ice/50"
    >
      <PiPlus className="size-6" />
      {t("createBlock")}
    </button>
  );
}
