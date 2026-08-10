"use client";

import React, { useCallback, useState } from "react";
import { useModalWindowStore } from "@/app/store/modalWindowStore";
import { useWidgets } from "@/app/hooks/useWidgets";
import { useBlocksStore } from "@/app/store/blocksStore";
import { moveWidget as moveWidgetApi, moveWidgetToBlock as moveWidgetToBlockApi } from "@/app/services/constructor/widgetApi";
import { getNextRow } from "./layoutUtils";
import { getColumnsCount } from "./layoutUtils";
import WidgetListModal from "./WidgetListModal";
import WidgetMenu from "./WidgetMenu";
import HeadingWidget from "./widgetBlocks/HeadingWidget";
import SubheadingWidget from "./widgetBlocks/SubheadingWidget";
import TextWidget from "./widgetBlocks/TextWidget";
import GlossaryTextWidget from "./widgetBlocks/GlossaryTextWidget";
import GlossaryView from "./viewBlocks/GlossaryView";
import QuoteWidget from "./widgetBlocks/QuoteWidget";
import ListWidget from "./widgetBlocks/ListWidget";
import GenericWidget from "./widgetBlocks/GenericWidget";
import ImageWidget from "./widgetBlocks/ImageWidget";
import VideoWidget from "./widgetBlocks/VideoWidget";
import AudioWidget from "./widgetBlocks/AudioWidget";
import FormulaWidget from "./widgetBlocks/FormulaWidget";
import DividerWidget from "./widgetBlocks/DividerWidget";
import EmbedWidget from "./widgetBlocks/EmbedWidget";
import BannerWidget, { BannerSettings } from "./widgetBlocks/BannerWidget";
import WidgetSignSettings from "./widgetBlocks/WidgetSignSettings";
import { Widget } from "@/app/types/widget";
import { useTranslations } from "next-intl";
import MultipleChoice from "./taskBlocks/MultipleChoice";
import SingleChoice from "./taskBlocks/SingleChoice";
import DropDown from "./taskBlocks/DropDown";
import FillBlank from "./taskBlocks/FillBlank";
import Crossword from "./taskBlocks/Crossword";
import MatchPairs from "./taskBlocks/MatchPairs";
import SearchWord from "./taskBlocks/SearchWord";
import ConceptMap from "./taskBlocks/ConceptMap";
import Sort from "./taskBlocks/Sort";
import Order from "./taskBlocks/Order";
import DragDrop from "./taskBlocks/DragDrop";
import OpenAnswer from "./taskBlocks/OpenAnswer";
import TaskBlockWrapper from "./taskBlocks/TaskBlockWrapper";
import TaskSettingsMenu from "./taskBlocks/TaskSettingsMenu";
import TableWidget from "./widgetBlocks/TableWidget";
import CarouselWidget from "./widgetBlocks/CarouselWidget";
import { TaskType } from "@/app/types/enums";
import { PiPlus, PiSealCheck } from "react-icons/pi";
import { MenuItem } from "./editorUi";
import { confirmDelete, showError } from "@/app/libs/dialogs";

const TASK_WIDGET_TYPES = new Set<string>(Object.values(TaskType));

type LayoutPlaceholderProps = {
  className?: string;
  blockId: number;
  row: number;
  column: number;
  widget: Widget | null;
  /** Под готовым содержимым кнопка тихая, без рамки */
  compact?: boolean;
};

const LayoutPlaceholder = ({
  className,
  blockId,
  row,
  column,
  widget,
  compact = false,
}: LayoutPlaceholderProps) => {
  const t = useTranslations("blockEditor");
  const tUi = useTranslations("editorUi");
  const { addContent, removeContent } = useModalWindowStore();
  const {
    create: createWidget,
    update: updateWidget,
    uploadFile,
    remove: removeWidget,
  } = useWidgets();

  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = useCallback(async () => {
    if (!widget || isDeleting) return;
    if (!(await confirmDelete(t("confirmDeleteWidget")))) return;

    setIsDeleting(true);
    const success = await removeWidget(blockId, widget.id);
    if (!success) {
      showError(t("widgetDeleteError"));
    }
    setIsDeleting(false);
  }, [widget, blockId, isDeleting, removeWidget, t]);

  const handleChange = (value: string) => {
    if (!widget) return;
    updateWidget(widget.id, { ...widget.data, text: value });
  };

  const handleMediaChange = useCallback(
    (url: string) => {
      if (!widget) return;
      updateWidget(widget.id, { ...widget.data, url });
    },
    [widget, updateWidget]
  );

  const handleFileUpload = useCallback(
    async (file: File): Promise<string | null> => {
      if (!widget) return null;

      const result = await uploadFile(widget?.id, file);
      if (result) {
        return (result.data?.url as string) || "";
      }
      return null;
    },
    [widget, uploadFile]
  );

  // Move widget logic
  const { blocks, moveWidgetLocal, moveWidgetToBlockLocal } = useBlocksStore();

  const currentBlock = blocks.find((b) => b.id === blockId);
  const columnsCount = currentBlock ? getColumnsCount(currentBlock.layout_type) : 1;
  const columnWidgets = currentBlock
    ? currentBlock.widgets.filter((w) => w.column === column).sort((a, b) => a.row - b.row)
    : [];
  const widgetIndexInColumn = widget ? columnWidgets.findIndex((w) => w.id === widget.id) : -1;

  const canMoveUp = widgetIndexInColumn > 0;
  const canMoveDown = widget !== null && widgetIndexInColumn < columnWidgets.length - 1;
  const canMoveLeft = column > 0;
  const canMoveRight = column < columnsCount - 1;

  const handleMoveWidget = useCallback(
    async (newRow: number, newColumn: number) => {
      if (!widget) return;
      moveWidgetLocal(widget.id, newRow, newColumn);
      await moveWidgetApi(widget.id, newRow, newColumn);
    },
    [widget, moveWidgetLocal]
  );

  const handleMoveUp = useCallback(() => {
    if (!widget || !canMoveUp) return;
    const targetWidget = columnWidgets[widgetIndexInColumn - 1];
    // Swap rows
    moveWidgetLocal(widget.id, targetWidget.row, column);
    moveWidgetLocal(targetWidget.id, widget.row, column);
    moveWidgetApi(widget.id, targetWidget.row, column);
    moveWidgetApi(targetWidget.id, widget.row, column);
  }, [widget, canMoveUp, columnWidgets, widgetIndexInColumn, column, moveWidgetLocal]);

  const handleMoveDown = useCallback(() => {
    if (!widget || !canMoveDown) return;
    const targetWidget = columnWidgets[widgetIndexInColumn + 1];
    moveWidgetLocal(widget.id, targetWidget.row, column);
    moveWidgetLocal(targetWidget.id, widget.row, column);
    moveWidgetApi(widget.id, targetWidget.row, column);
    moveWidgetApi(targetWidget.id, widget.row, column);
  }, [widget, canMoveDown, columnWidgets, widgetIndexInColumn, column, moveWidgetLocal]);

  const handleMoveLeft = useCallback(() => {
    if (!widget || !canMoveLeft) return;
    const targetColumn = column - 1;
    const targetColumnWidgets = currentBlock
      ? currentBlock.widgets.filter((w) => w.column === targetColumn)
      : [];
    const newRow = targetColumnWidgets.length > 0
      ? Math.max(...targetColumnWidgets.map((w) => w.row)) + 1
      : 0;
    handleMoveWidget(newRow, targetColumn);
  }, [widget, canMoveLeft, column, currentBlock, handleMoveWidget]);

  const handleMoveRight = useCallback(() => {
    if (!widget || !canMoveRight) return;
    const targetColumn = column + 1;
    const targetColumnWidgets = currentBlock
      ? currentBlock.widgets.filter((w) => w.column === targetColumn)
      : [];
    const newRow = targetColumnWidgets.length > 0
      ? Math.max(...targetColumnWidgets.map((w) => w.row)) + 1
      : 0;
    handleMoveWidget(newRow, targetColumn);
  }, [widget, canMoveRight, column, currentBlock, handleMoveWidget]);

  // Cross-block movement
  const blockIndex = blocks.findIndex((b) => b.id === blockId);
  const prevBlock = blockIndex > 0 ? blocks[blockIndex - 1] : null;
  const nextBlock = blockIndex < blocks.length - 1 ? blocks[blockIndex + 1] : null;
  const canMoveToBlockUp = widget !== null && prevBlock !== null;
  const canMoveToBlockDown = widget !== null && nextBlock !== null;

  const handleMoveToBlockUp = useCallback(() => {
    if (!widget || !prevBlock) return;
    const targetWidgets = prevBlock.widgets.filter((w) => w.column === 0);
    const newRow = getNextRow(targetWidgets);
    moveWidgetToBlockLocal(widget.id, blockId, prevBlock.id, newRow, 0);
    moveWidgetToBlockApi(widget.id, prevBlock.id, newRow, 0);
  }, [widget, prevBlock, blockId, moveWidgetToBlockLocal]);

  const handleMoveToBlockDown = useCallback(() => {
    if (!widget || !nextBlock) return;
    const targetWidgets = nextBlock.widgets.filter((w) => w.column === 0);
    const newRow = getNextRow(targetWidgets);
    moveWidgetToBlockLocal(widget.id, blockId, nextBlock.id, newRow, 0);
    moveWidgetToBlockApi(widget.id, nextBlock.id, newRow, 0);
  }, [widget, nextBlock, blockId, moveWidgetToBlockLocal]);

  if (widget) {
    const textValue = (widget.data?.text as string) || "";
    let widgetContent: React.ReactNode = null;

    switch (widget.type) {
      case "heading":
        widgetContent = (
          <HeadingWidget value={textValue} onChange={handleChange} />
        );
        break;
      case "subheading":
        widgetContent = (
          <SubheadingWidget value={textValue} onChange={handleChange} />
        );
        break;
      case "text":
        const vAlign = (widget.data as Record<string, unknown>)?.verticalAlign as string | undefined;
        widgetContent = (
          <TextWidget
            value={textValue}
            onChange={handleChange}
            verticalAlign={(vAlign as "top" | "center" | "bottom") || "top"}
            onVerticalAlignChange={(align) => updateWidget(widget.id, { ...widget.data, verticalAlign: align })}
          />
        );
        break;
      case "glossary_text":
        const glossaryData = widget.data as { content?: string; wordIds?: string[] } | undefined;
        widgetContent = (
          <GlossaryTextWidget
            value={{
              content: glossaryData?.content || "",
              wordIds: glossaryData?.wordIds || [],
            }}
            onChange={(value) => updateWidget(widget.id, value)}
          />
        );
        break;
      case "glossary":
        // Glossary widget shows all words from book glossary - no editor needed
        widgetContent = (
          <div className="w-full rounded-xl border border-slate-200 p-4">
            <GlossaryView value={widget.data} />
          </div>
        );
        break;
      case "quote":
        widgetContent = (
          <QuoteWidget value={textValue} onChange={handleChange} />
        );
        break;
      case "list":
        widgetContent = (
          <ListWidget value={textValue} onChange={handleChange} />
        );
        break;
      case "image":
        widgetContent = (
          <ImageWidget
            value={widget.data}
            onChange={handleMediaChange}
            onTextChange={handleChange}
            onFileUpload={handleFileUpload}
          />
        );
        break;
      case "video":
        widgetContent = (
          <VideoWidget
            value={widget.data}
            onChange={handleMediaChange}
            onTextChange={handleChange}
            onFileUpload={handleFileUpload}
          />
        );
        break;
      case "audio":
        widgetContent = (
          <AudioWidget
            value={widget.data}
            onChange={handleMediaChange}
            onTextChange={handleChange}
            onFileUpload={handleFileUpload}
          />
        );
        break;
      case "formula":
        widgetContent = (
          <FormulaWidget value={textValue} onChange={handleChange} />
        );
        break;
      case "divider":
        widgetContent = (
          <DividerWidget value={textValue} onChange={handleChange} />
        );
        break;
      case "embed":
        widgetContent = (
          <EmbedWidget value={textValue} onChange={handleChange} />
        );
        break;
      case "banner":
        const bannerData = (widget.data as { text?: string; bgColor?: string; textColor?: string; fontSize?: string; height?: number; bgImage?: string }) || {};
        widgetContent = (
          <BannerWidget
            value={{
              text: bannerData.text || "",
              bgColor: bannerData.bgColor || "#1e40af",
              textColor: bannerData.textColor || "#ffffff",
              fontSize: (bannerData.fontSize as "sm" | "base" | "lg" | "xl" | "2xl" | "3xl") || "2xl",
              height: bannerData.height || 200,
              bgImage: bannerData.bgImage,
            }}
            onChange={(data) => updateWidget(widget.id, data)}
          />
        );
        break;
      case "multiple_choice":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <MultipleChoice widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "single_choice":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <SingleChoice widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "dropdown":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <DropDown widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "fill_blank":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <FillBlank widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "crossword":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <Crossword widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "match_pairs":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <MatchPairs widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "word_search":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <SearchWord widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "concept_map":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <ConceptMap widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "sort":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <Sort widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "order":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <Order widgetId={widget.id} questionType="order" />
          </TaskBlockWrapper>
        );
        break;
      case "sentence_order":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <Order widgetId={widget.id} questionType="sentence_order" />
          </TaskBlockWrapper>
        );
        break;
      case "drag_drop":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <DragDrop widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "open_answer":
        widgetContent = (
          <TaskBlockWrapper widgetId={widget.id}>
            <OpenAnswer widgetId={widget.id} />
          </TaskBlockWrapper>
        );
        break;
      case "widget_table":
        widgetContent = (
          <TableWidget
            widget={widget}
            blockId={blockId}
            onUpdate={(data) => updateWidget(widget.id, data)}
          />
        );
        break;
      case "widget_carousel":
        widgetContent = (
          <CarouselWidget
            widget={widget}
            blockId={blockId}
            onUpdate={(data) => updateWidget(widget.id, data)}
          />
        );
        break;
      default:
        widgetContent = <GenericWidget type={widget.type} />;
    }

    // Sign display for content widgets
    const wd = widget.data as Record<string, unknown> | undefined;
    const wSignUrl = !TASK_WIDGET_TYPES.has(widget.type) ? (wd?.signUrl as string | undefined) : undefined;
    const wSignSize = (wd?.signSize as string) || "md";
    const wSignMode = (wd?.signMode as string) || "inline";
    const signSizeClass: Record<string, string> = { sm: "w-6 h-6", md: "w-8 h-8", lg: "w-12 h-12", xl: "w-16 h-16" };
    const signImg = wSignUrl ? (
      <img src={wSignUrl} alt={tUi("signTitle")} className={`${signSizeClass[wSignSize] || signSizeClass.md} object-contain flex-shrink-0`} />
    ) : null;

    const wrappedContent = wSignUrl ? (
      wSignMode === "absolute" ? (
        <div className="relative">
          {wSignSize === "sm" && (
            <div className="absolute top-0 -left-8">
              <img src={wSignUrl} alt={tUi("signTitle")} className="w-6 h-6 object-contain" />
            </div>
          )}
          {wSignSize === "md" && (
            <div className="absolute top-0 -left-10">
              <img src={wSignUrl} alt={tUi("signTitle")} className="w-8 h-8 object-contain" />
            </div>
          )}
          {wSignSize === "lg" && (
            <div className="absolute top-0 -left-14">
              <img src={wSignUrl} alt={tUi("signTitle")} className="w-12 h-12 object-contain" />
            </div>
          )}
          {wSignSize === "xl" && (
            <div className="absolute top-0 -left-18">
              <img src={wSignUrl} alt={tUi("signTitle")} className="w-16 h-16 object-contain" />
            </div>
          )}
          <div>{widgetContent}</div>
        </div>
      ) : (
        <div className="flex items-start gap-2">
          {signImg}
          <div className="flex-1">{widgetContent}</div>
        </div>
      )
    ) : widgetContent;

    return (
      <div className="group relative w-full h-full">
        {wrappedContent}
        <div className="absolute right-1.5 top-1.5 z-10 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 has-[[aria-expanded=true]]:z-30 has-[[aria-expanded=true]]:opacity-100 pointer-coarse:opacity-100">
          <WidgetMenu
            onDelete={handleDelete}
            onMoveUp={handleMoveUp}
            onMoveDown={handleMoveDown}
            onMoveLeft={handleMoveLeft}
            onMoveRight={handleMoveRight}
            onMoveToBlockUp={handleMoveToBlockUp}
            onMoveToBlockDown={handleMoveToBlockDown}
            canMoveUp={canMoveUp}
            canMoveDown={canMoveDown}
            canMoveLeft={canMoveLeft}
            canMoveRight={canMoveRight}
            canMoveToBlockUp={canMoveToBlockUp}
            canMoveToBlockDown={canMoveToBlockDown}
            isDeleting={isDeleting}
          >
            {TASK_WIDGET_TYPES.has(widget.type) && (
              <TaskSettingsMenu widgetId={widget.id} />
            )}
            {widget.type === "banner" && (
              <BannerSettings
                value={{
                  text: ((widget.data as Record<string, unknown>)?.text as string) || "",
                  bgColor: ((widget.data as Record<string, unknown>)?.bgColor as string) || "#1e40af",
                  textColor: ((widget.data as Record<string, unknown>)?.textColor as string) || "#ffffff",
                  fontSize: (((widget.data as Record<string, unknown>)?.fontSize as string) || "2xl") as "sm" | "base" | "lg" | "xl" | "2xl" | "3xl",
                  height: ((widget.data as Record<string, unknown>)?.height as number) || 200,
                  bgImage: ((widget.data as Record<string, unknown>)?.bgImage as string) || undefined,
                }}
                onChange={(data) => updateWidget(widget.id, data)}
                onFileUpload={handleFileUpload}
              />
            )}
            {!TASK_WIDGET_TYPES.has(widget.type) && (
              <MenuItem
                icon={<PiSealCheck />}
                onClick={() =>
                  addContent(
                    <WidgetSignSettings
                      signUrl={(widget.data as Record<string, unknown>)?.signUrl as string | undefined}
                      signSize={(widget.data as Record<string, unknown>)?.signSize as string | undefined}
                      signMode={(widget.data as Record<string, unknown>)?.signMode as string | undefined}
                      onChange={(patch) => updateWidget(widget.id, { ...widget.data, ...patch })}
                      onFileUpload={handleFileUpload}
                    />
                  )
                }
              >
                {tUi("signTitle")}
              </MenuItem>
            )}
          </WidgetMenu>
        </div>
      </div>
    );
  }

  const handleOpen = () => {
    addContent(
      <WidgetListModal
        onSelect={async (widgetType) => {
          removeContent();
          await createWidget(blockId, widgetType, {}, row, column);
        }}
      />
    );
  };

  return (
    <button
      type="button"
      onClick={handleOpen}
      className={`flex items-center gap-2 font-semibold text-slate-600 transition-colors hover:text-blue-700 ${
        compact
          ? "h-9 self-start rounded-lg px-2.5 text-sm hover:bg-ice"
          : "h-full min-h-12 w-full justify-center rounded-xl border-2 border-dashed border-slate-300 px-3 text-[15px] hover:border-blue-700 hover:bg-ice/50"
      } ${className ?? ""}`}
    >
      <PiPlus className="size-5 shrink-0" />
      {tUi("addWidget")}
    </button>
  );
};

export default LayoutPlaceholder;
