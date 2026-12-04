"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PiSealCheck } from "react-icons/pi";
import { TaskSettingsMenu } from "@/features/edit-task";
import { useWidgets, type Widget, type WidgetData } from "@/entities/block";
import { isTaskWidget } from "@/entities/question";
import { confirmDelete, showError } from "@/shared/lib/dialogs";
import { useModalWindowStore } from "@/shared/lib/modal";
import { MenuItem } from "@/shared/ui/editor";
import { readBanner } from "../lib/banner";
import { useWidgetMoves } from "../model/useWidgetMoves";
import { BannerSettings } from "./edit/BannerWidget";
import { WidgetSignSettings } from "./edit/WidgetSignSettings";
import { WidgetForm } from "./WidgetForm";
import { WidgetMenu } from "./WidgetMenu";
import { WidgetSign } from "./WidgetSign";

type WidgetEditorProps = {
  blockId: number;
  column: number;
  widget: Widget;
};

/** Виджет в редакторе: сама форма, условный знак и меню справа сверху */
export function WidgetEditor({ blockId, column, widget }: WidgetEditorProps) {
  const t = useTranslations("blockEditor");
  const tUi = useTranslations("editorUi");
  const { addContent } = useModalWindowStore();
  const { update, uploadFile, remove } = useWidgets();
  const moves = useWidgetMoves(widget, blockId, column);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleUpdate = (data: WidgetData) => update(widget.id, data);

  const handleFileUpload = async (file: File) => {
    const uploaded = await uploadFile(widget.id, file);
    return uploaded && ((uploaded.data?.url as string) || "");
  };

  const handleDelete = async () => {
    if (isDeleting || !(await confirmDelete(t("confirmDeleteWidget")))) return;
    setIsDeleting(true);
    if (!(await remove(blockId, widget.id))) showError(t("widgetDeleteError"));
    setIsDeleting(false);
  };

  const openSignSettings = () => {
    const { signUrl, signSize, signMode } = (widget.data ?? {}) as Record<string, string | undefined>;
    addContent(
      <WidgetSignSettings
        signUrl={signUrl}
        signSize={signSize}
        signMode={signMode}
        onChange={(patch) => handleUpdate({ ...widget.data, ...patch })}
        onFileUpload={handleFileUpload}
      />
    );
  };

  return (
    <div className="group relative w-full h-full">
      <WidgetSign widget={widget}>
        <WidgetForm widget={widget} blockId={blockId} onUpdate={handleUpdate} onFileUpload={handleFileUpload} />
      </WidgetSign>
      <div className="absolute right-1.5 top-1.5 z-10 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 has-[[aria-expanded=true]]:z-30 has-[[aria-expanded=true]]:opacity-100 pointer-coarse:opacity-100">
        <WidgetMenu moves={moves} onDelete={handleDelete} isDeleting={isDeleting}>
          {isTaskWidget(widget.type) && <TaskSettingsMenu widgetId={widget.id} />}
          {widget.type === "banner" && (
            <BannerSettings value={readBanner(widget.data)} onChange={handleUpdate} onFileUpload={handleFileUpload} />
          )}
          {!isTaskWidget(widget.type) && (
            <MenuItem icon={<PiSealCheck />} onClick={openSignSettings}>
              {tUi("signTitle")}
            </MenuItem>
          )}
        </WidgetMenu>
      </div>
    </div>
  );
}
