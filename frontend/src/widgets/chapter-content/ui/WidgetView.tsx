"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  ConceptMapView,
  CrosswordView,
  DragDropView,
  DropDownView,
  FillBlankView,
  MatchPairsView,
  MultipleChoiceView,
  OpenAnswerView,
  OrderView,
  SearchWordView,
  SentenceOrderView,
  SingleChoiceView,
  SortView,
} from "@/features/solve-task";
import type { Widget } from "@/entities/block";
import { readBanner } from "../lib/banner";
import { readGlossaryText } from "../lib/glossaryText";
import { AudioView } from "./view/AudioView";
import { BannerView } from "./view/BannerView";
import { CarouselView } from "./view/CarouselView";
import { DividerView } from "./view/DividerView";
import { EmbedView } from "./view/EmbedView";
import { FormulaView } from "./view/FormulaView";
import { GlossaryTextView } from "./view/GlossaryTextView";
import { GlossaryView } from "./view/GlossaryView";
import { HeadingView } from "./view/HeadingView";
import { ImageView } from "./view/ImageView";
import { ListItemView } from "./view/ListItemView";
import { QuoteView } from "./view/QuoteView";
import { SubheadingView } from "./view/SubheadingView";
import { TableView } from "./view/TableView";
import { TextView } from "./view/TextView";
import { VideoView } from "./view/VideoView";
import { WidgetSign } from "./WidgetSign";

const text = (widget: Widget) => (widget.data?.text as string) || "";
const url = (widget: Widget) => (widget.data?.url as string) || "";

/** Как показать виджет читателю. Новый тип виджета добавляется сюда и в WidgetForm */
const VIEWS: Record<string, (widget: Widget) => ReactNode> = {
  heading: (w) => <HeadingView value={text(w)} />,
  subheading: (w) => <SubheadingView value={text(w)} />,
  text: (w) => <TextView value={text(w)} />,
  glossary_text: (w) => <GlossaryTextView value={readGlossaryText(w.data)} />,
  glossary: () => <GlossaryView />,
  quote: (w) => <QuoteView value={text(w)} />,
  list: (w) => <ListItemView value={text(w)} />,
  image: (w) => <ImageView value={url(w)} text={text(w)} />,
  video: (w) => <VideoView value={url(w)} text={text(w)} />,
  audio: (w) => <AudioView value={url(w)} text={text(w)} />,
  formula: (w) => <FormulaView value={text(w)} />,
  divider: (w) => <DividerView value={text(w)} />,
  embed: (w) => <EmbedView value={text(w)} />,
  banner: (w) => <BannerView value={readBanner(w.data)} />,

  multiple_choice: (w) => <MultipleChoiceView widgetId={w.id} />,
  single_choice: (w) => <SingleChoiceView widgetId={w.id} />,
  dropdown: (w) => <DropDownView widgetId={w.id} />,
  fill_blank: (w) => <FillBlankView widgetId={w.id} />,
  crossword: (w) => <CrosswordView widgetId={w.id} />,
  match_pairs: (w) => <MatchPairsView widgetId={w.id} />,
  word_search: (w) => <SearchWordView widgetId={w.id} />,
  concept_map: (w) => <ConceptMapView widgetId={w.id} />,
  sort: (w) => <SortView widgetId={w.id} />,
  order: (w) => <OrderView widgetId={w.id} />,
  sentence_order: (w) => <SentenceOrderView widgetId={w.id} />,
  drag_drop: (w) => <DragDropView widgetId={w.id} />,
  open_answer: (w) => <OpenAnswerView widgetId={w.id} />,

  widget_table: (w) => <TableView widget={w} />,
  widget_carousel: (w) => <CarouselView widget={w} />,
};

const ALIGN: Record<string, string> = {
  center: "flex flex-col justify-center",
  bottom: "flex flex-col justify-end",
};

export function WidgetView({ widget }: { widget: Widget }) {
  const t = useTranslations("blockEditor");
  const view = VIEWS[widget.type];

  return (
    <div className={`w-full h-full ${ALIGN[widget.data?.verticalAlign as string] ?? ""}`}>
      <WidgetSign widget={widget}>
        {view ? (
          view(widget)
        ) : (
          <div className="w-full rounded-2xl bg-slate-100 p-4 text-center text-slate-600">
            {t("unknownWidgetType")} {widget.type}
          </div>
        )}
      </WidgetSign>
    </div>
  );
}
