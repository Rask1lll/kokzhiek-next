"use client";

import { PiArrowsOutCardinal, PiBookOpen, PiCaretDown, PiCheckSquare, PiFileText, PiGridFour, PiHash, PiImage, PiLink, PiListBullets, PiPencilLine, PiRadioButton, PiStack, PiTarget } from "react-icons/pi";

export const tasks = [
  {
    type: "multiple_choice",
    title: "Несколько из списка",
    description: "Выбор одного или нескольких правильных ответов с галочками",
    icon: <PiCheckSquare className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "single_choice",
    title: "Один из списка",
    description: "Выбор одного правильного ответа из предложенных вариантов",
    icon: <PiRadioButton className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "dropdown",
    title: "Раскрывающийся список",
    description: "Выбор одного ответа из выпадающего меню",
    icon: <PiCaretDown className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "fill_blank",
    title: "Пропуск",
    description: "Ввод текста в пропущенное место",
    icon: <PiPencilLine className="w-5 h-5 text-blue-700" />,
  },
  // {
  //   type: "elements_on_image",
  //   title: "Элементы на изображении",
  //   description: "Размещение интерактивных элементов поверх изображения",
  //   icon: <PiImage className="w-5 h-5 text-blue-700" />,
  // },
  {
    type: "match_pairs",
    title: "Соедините пары",
    description: "Перетаскивание вариантов в соответствующие ячейки",
    icon: <PiLink className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "concept_map",
    title: "Карта понятий",
    description: "Таблица с возможностью рисовать стрелки между ячейками",
    icon: <PiGridFour className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "drag_drop",
    title: "Перетаскивание",
    description: "Перетаскивание вариантов ответов в правильные точки",
    icon: <PiArrowsOutCardinal className="w-5 h-5 text-blue-700" />,
  },
  // {
  //   type: "drag_to_image",
  //   title: "Перетащить на изображение",
  //   description: "Перетаскивание кружков с номерами на изображение",
  //   icon: <PiTarget className="w-5 h-5 text-blue-700" />,
  // },
  {
    type: "sort",
    title: "Сортировать",
    description: "Распределение ответов по группам (колонкам)",
    icon: <PiStack className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "order",
    title: "Упорядочить",
    description: "Расположение ответов в правильном порядке",
    icon: <PiListBullets className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "sentence_order",
    title: "Собери предложение",
    description: "Расположите слова, чтобы составить предложение",
    icon: <PiBookOpen className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "word_search",
    title: "Сетка букв",
    description: "Поиск слов в сетке букв",
    icon: <PiHash className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "crossword",
    title: "Кроссворд",
    description: "Разгадывание кроссворда по определениям",
    icon: <PiGridFour className="w-5 h-5 text-blue-700" />,
  },
  {
    type: "open_answer",
    title: "Открытый ответ",
    description: "Развёрнутый текстовый ответ (эссе, сочинение)",
    icon: <PiFileText className="w-5 h-5 text-blue-700" />,
  },
];

export type TaskType = (typeof tasks)[number]["type"];
