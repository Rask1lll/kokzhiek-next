import { PiBookOpen, PiCode, PiFlag, PiGlobe, PiGridFour, PiImage, PiMinus, PiMusicNotes, PiStack, PiTextAlignLeft, PiTextT, PiTextUnderline, PiVideo } from "react-icons/pi";
export const widgets = [
  {
    type: "heading",
    title: "Заголовок",
    description: "Крупный заголовок для начала блока или раздела",
    icon: <PiTextT className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "subheading",
    title: "Подзаголовок",
    description: "Подзаголовок для структурирования текста",
    icon: <PiTextUnderline className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "text",
    title: "Текст",
    description: "Обычный параграф текста",
    icon: <PiTextAlignLeft className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "glossary_text",
    title: "Текст с глоссарием",
    description: "Текст с интерактивными переводами слов",
    icon: <PiBookOpen className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "glossary",
    title: "Словарь",
    description: "Полный список всех слов глоссария, отсортированный по алфавиту",
    icon: <PiBookOpen className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "quote",
    title: "Цитата",
    description: "Выделенная цитата или важная мысль",
    icon: <PiTextAlignLeft className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "list",
    title: "Список",
    description: "Маркированный или нумерованный список",
    icon: <PiTextAlignLeft className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "image",
    title: "Фото",
    description: "Изображение или иллюстрация",
    icon: <PiImage className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "video",
    title: "Видео",
    description: "Встроенный видеоролик",
    icon: <PiVideo className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "audio",
    title: "Аудио",
    description: "Аудиозапись, подкаст или музыка",
    icon: <PiMusicNotes className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "formula",
    title: "Формула",
    description: "Математическая формула в формате LaTeX",
    icon: <PiCode className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "divider",
    title: "Разделитель",
    description: "Тонкая линия для разделения смысловых блоков",
    icon: <PiMinus className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "embed",
    title: "Встраивание",
    description: "Встраивание внешнего контента через iframe",
    icon: <PiGlobe className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "banner",
    title: "Баннер",
    description: "Декоративный баннер с цветным фоном и крупным текстом",
    icon: <PiFlag className="w-5 h-5 text-blue-700" />,
  },
];

// Контейнерные виджеты (таблица, карусель и т.д.)
export const containers = [
  {
    type: "widget_table",
    title: "Таблица",
    description: "Таблица с ячейками для любого контента",
    icon: <PiGridFour className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "widget_carousel",
    title: "Карусель",
    description: "Слайдер с переключаемыми слайдами",
    icon: <PiStack className="w-5 h-5 text-blue-700" />,
  },
];
