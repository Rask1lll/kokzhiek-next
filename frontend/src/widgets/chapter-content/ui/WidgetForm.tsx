"use client";

import type { ComponentType, ReactNode } from "react";
import {
  ConceptMap,
  Crossword,
  DragDrop,
  DropDown,
  FillBlank,
  MatchPairs,
  MultipleChoice,
  OpenAnswer,
  Order,
  SearchWord,
  SingleChoice,
  Sort,
  TaskBlockWrapper,
} from "@/features/edit-task";
import type { Widget, WidgetData } from "@/entities/block";
import { readBanner } from "../lib/banner";
import { readGlossaryText } from "../lib/glossaryText";
import { AudioWidget } from "./edit/AudioWidget";
import { BannerWidget } from "./edit/BannerWidget";
import { CarouselWidget } from "./edit/CarouselWidget";
import { DividerWidget } from "./edit/DividerWidget";
import { EmbedWidget } from "./edit/EmbedWidget";
import { FormulaWidget } from "./edit/FormulaWidget";
import { GenericWidget } from "./edit/GenericWidget";
import { GlossaryTextWidget } from "./edit/GlossaryTextWidget";
import { HeadingWidget } from "./edit/HeadingWidget";
import { ImageWidget } from "./edit/ImageWidget";
import { ListWidget } from "./edit/ListWidget";
import { QuoteWidget } from "./edit/QuoteWidget";
import { SubheadingWidget } from "./edit/SubheadingWidget";
import { TableWidget } from "./edit/TableWidget";
import { TextWidget } from "./edit/TextWidget";
import { VideoWidget } from "./edit/VideoWidget";
import { GlossaryView } from "./view/GlossaryView";

type WidgetFormProps = {
  widget: Widget;
  blockId: number;
  /** Заменяет данные виджета целиком */
  onUpdate: (data: WidgetData) => void;
  onFileUpload: (file: File) => Promise<string | null>;
};

const textProps = ({ widget, onUpdate }: WidgetFormProps) => ({
  value: (widget.data?.text as string) || "",
  onChange: (text: string) => onUpdate({ ...widget.data, text }),
});

const mediaProps = ({ widget, onUpdate, onFileUpload }: WidgetFormProps) => ({
  value: widget.data,
  onChange: (url: string) => onUpdate({ ...widget.data, url }),
  onTextChange: (text: string) => onUpdate({ ...widget.data, text }),
  onFileUpload,
});

const task = (Task: ComponentType<{ widgetId: number }>) =>
  function TaskForm({ widget }: WidgetFormProps) {
    return (
      <TaskBlockWrapper widgetId={widget.id}>
        <Task widgetId={widget.id} />
      </TaskBlockWrapper>
    );
  };

/** Чем редактировать виджет. Новый тип виджета добавляется сюда и в WidgetView */
const FORMS: Record<string, (props: WidgetFormProps) => ReactNode> = {
  heading: (p) => <HeadingWidget {...textProps(p)} />,
  subheading: (p) => <SubheadingWidget {...textProps(p)} />,
  text: (p) => (
    <TextWidget
      {...textProps(p)}
      verticalAlign={(p.widget.data?.verticalAlign as "top" | "center" | "bottom") || "top"}
      onVerticalAlignChange={(verticalAlign) => p.onUpdate({ ...p.widget.data, verticalAlign })}
    />
  ),
  glossary_text: (p) => <GlossaryTextWidget value={readGlossaryText(p.widget.data)} onChange={p.onUpdate} />,
  // Словарь собирается сам из слов книги, редактировать в нём нечего
  glossary: () => (
    <div className="w-full rounded-xl border border-slate-200 p-4">
      <GlossaryView />
    </div>
  ),
  quote: (p) => <QuoteWidget {...textProps(p)} />,
  list: (p) => <ListWidget {...textProps(p)} />,
  image: (p) => <ImageWidget {...mediaProps(p)} />,
  video: (p) => <VideoWidget {...mediaProps(p)} />,
  audio: (p) => <AudioWidget {...mediaProps(p)} />,
  formula: (p) => <FormulaWidget {...textProps(p)} />,
  divider: (p) => <DividerWidget {...textProps(p)} />,
  embed: (p) => <EmbedWidget {...textProps(p)} />,
  banner: (p) => <BannerWidget value={readBanner(p.widget.data)} onChange={p.onUpdate} />,

  multiple_choice: task(MultipleChoice),
  single_choice: task(SingleChoice),
  dropdown: task(DropDown),
  fill_blank: task(FillBlank),
  crossword: task(Crossword),
  match_pairs: task(MatchPairs),
  word_search: task(SearchWord),
  concept_map: task(ConceptMap),
  sort: task(Sort),
  order: task(Order),
  sentence_order: task(Order),
  drag_drop: task(DragDrop),
  open_answer: task(OpenAnswer),

  widget_table: ({ widget, blockId, onUpdate }) => <TableWidget widget={widget} blockId={blockId} onUpdate={onUpdate} />,
  widget_carousel: ({ widget, blockId, onUpdate }) => (
    <CarouselWidget widget={widget} blockId={blockId} onUpdate={onUpdate} />
  ),
};

export function WidgetForm(props: WidgetFormProps) {
  const form = FORMS[props.widget.type];
  return form ? form(props) : <GenericWidget type={props.widget.type} />;
}
