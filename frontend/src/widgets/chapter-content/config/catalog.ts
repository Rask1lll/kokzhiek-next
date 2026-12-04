import type { IconType } from "react-icons";
import {
  PiArrowsOutCardinal,
  PiBookOpen,
  PiCaretDown,
  PiCheckSquare,
  PiCode,
  PiFileText,
  PiFlag,
  PiGlobe,
  PiGridFour,
  PiHash,
  PiImage,
  PiLink,
  PiListBullets,
  PiMinus,
  PiMusicNotes,
  PiPencilLine,
  PiRadioButton,
  PiStack,
  PiTextAlignLeft,
  PiTextT,
  PiTextUnderline,
  PiVideo,
} from "react-icons/pi";

type CatalogItem = { type: string; Icon: IconType };

// Названия и описания лежат в переводах: widgetTypes, taskTypes, containerTypes

export const widgets: CatalogItem[] = [
  { type: "heading", Icon: PiTextT },
  { type: "subheading", Icon: PiTextUnderline },
  { type: "text", Icon: PiTextAlignLeft },
  { type: "glossary_text", Icon: PiBookOpen },
  { type: "glossary", Icon: PiBookOpen },
  { type: "quote", Icon: PiTextAlignLeft },
  { type: "list", Icon: PiTextAlignLeft },
  { type: "image", Icon: PiImage },
  { type: "video", Icon: PiVideo },
  { type: "audio", Icon: PiMusicNotes },
  { type: "formula", Icon: PiCode },
  { type: "divider", Icon: PiMinus },
  { type: "embed", Icon: PiGlobe },
  { type: "banner", Icon: PiFlag },
];

export const tasks: CatalogItem[] = [
  { type: "multiple_choice", Icon: PiCheckSquare },
  { type: "single_choice", Icon: PiRadioButton },
  { type: "dropdown", Icon: PiCaretDown },
  { type: "fill_blank", Icon: PiPencilLine },
  { type: "match_pairs", Icon: PiLink },
  { type: "concept_map", Icon: PiGridFour },
  { type: "drag_drop", Icon: PiArrowsOutCardinal },
  { type: "sort", Icon: PiStack },
  { type: "order", Icon: PiListBullets },
  { type: "sentence_order", Icon: PiBookOpen },
  { type: "word_search", Icon: PiHash },
  { type: "crossword", Icon: PiGridFour },
  { type: "open_answer", Icon: PiFileText },
];

export const containers: CatalogItem[] = [
  { type: "widget_table", Icon: PiGridFour },
  { type: "widget_carousel", Icon: PiStack },
];
