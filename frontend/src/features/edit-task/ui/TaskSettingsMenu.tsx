"use client";

import { useTranslations } from "next-intl";
import { PiLightbulb, PiPaintBucket, PiSealCheck, PiStar } from "react-icons/pi";
import { useModalWindowStore } from "@/shared/lib/modal";
import { MenuItem } from "@/shared/ui/editor";
import { BgSettingsModal } from "./BgSettingsModal";
import { HintSettingsModal } from "./HintSettingsModal";
import { PointsSettingsModal } from "./PointsSettingsModal";
import { SignSettingsModal } from "./SignSettingsModal";

type TaskSettingsMenuProps = {
  widgetId: number;
};

export function TaskSettingsMenu({ widgetId }: TaskSettingsMenuProps) {
  const t = useTranslations("editorUi");
  const { addContent } = useModalWindowStore();

  return (
    <>
      <MenuItem icon={<PiPaintBucket />} onClick={() => addContent(<BgSettingsModal widgetId={widgetId} />)}>
        {t("bgMenu")}
      </MenuItem>
      <MenuItem icon={<PiSealCheck />} onClick={() => addContent(<SignSettingsModal widgetId={widgetId} />)}>
        {t("signTitle")}
      </MenuItem>
      <MenuItem icon={<PiLightbulb />} onClick={() => addContent(<HintSettingsModal widgetId={widgetId} />)}>
        {t("hintTitle")}
      </MenuItem>
      <MenuItem icon={<PiStar />} onClick={() => addContent(<PointsSettingsModal widgetId={widgetId} />)}>
        {t("pointsMenu")}
      </MenuItem>
    </>
  );
}
