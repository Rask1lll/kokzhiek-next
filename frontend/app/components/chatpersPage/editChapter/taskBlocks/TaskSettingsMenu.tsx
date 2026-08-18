"use client";

import { useModalWindowStore } from "@/app/store/modalWindowStore";
import { BgSettingsModal } from "./BgSettingsModal";
import { SignSettingsModal } from "./SignSettingsModal";
import { HintSettingsModal } from "./HintSettingsModal";
import { PointsSettingsModal } from "./PointsSettingsModal";
import { useTranslations } from "next-intl";
import { MenuItem } from "../editorUi";
import { PiLightbulb, PiPaintBucket, PiSealCheck, PiStar } from "react-icons/pi";

type TaskSettingsMenuProps = {
  widgetId: number;
};

export default function TaskSettingsMenu({ widgetId }: TaskSettingsMenuProps) {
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
