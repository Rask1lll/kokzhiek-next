import { Subject } from "@/app/types/subject";

export const subjectName = (subject: Subject, locale: string) =>
  (locale === "kk" ? subject.name_kz : subject.name_ru) || subject.name_ru;

export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
