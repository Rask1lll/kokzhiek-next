import type { GlossaryWord } from "@/entities/glossary";

const KAZAKH_ALPHABET = "АӘБВГҒДЕЁЖЗИЙКҚЛМНҢОӨПРСТУҮҰФХҺЦЧШЩЪЫІЬЭЮЯ";

/** Буквы вне алфавита (латиница, цифры) идут в конце */
const position = (letter: string) => {
  const index = KAZAKH_ALPHABET.indexOf(letter);
  return index === -1 ? KAZAKH_ALPHABET.length : index;
};

export function groupByLetter(words: GlossaryWord[]): { letter: string; words: GlossaryWord[] }[] {
  const groups = new Map<string, GlossaryWord[]>();
  for (const word of [...words].sort((a, b) => a.word.localeCompare(b.word, "kk"))) {
    const letter = word.word.trim().charAt(0).toUpperCase();
    groups.set(letter, [...(groups.get(letter) ?? []), word]);
  }
  return [...groups].map(([letter, own]) => ({ letter, words: own })).sort((a, b) => position(a.letter) - position(b.letter));
}
