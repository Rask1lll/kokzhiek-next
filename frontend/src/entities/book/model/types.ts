import type { Chapter, Section } from "@/entities/chapter/@x/book";
import type { Subject } from "@/entities/subject/@x/book";

export type BookStatus = "draft" | "pending" | "published" | "archived";

export type Grade = {
  id: number;
  level: number;
  section: string | null;
  label: string;
};

export type BookSettings = {
  author?: string;
  difficulty?: string;
};

export type Collaborator = {
  id: number;
  name: string;
  email: string;
};

export type Book = {
  id: number;
  title: string;
  language: string;
  status?: BookStatus;
  rejection_reason?: string | null;
  subject?: Subject;
  grade?: Grade;
  description?: string;
  cover_image_url?: string;
  settings?: BookSettings;
  sections?: Section[];
  chapters?: Chapter[];
  publication?: {
    is_published: boolean;
    publisher_id: number | null;
    year: number | null;
    edition: string | null;
    isbn: string | null;
  };
  created_at?: string;
  updated_at?: string;
  created_by?: number;
  updated_by?: number | null;
  collaborators?: Collaborator[];
};
export type CreateBookPayload = {
  title: string;
  description?: string;
  language?: string;
  grade_id?: number;
  subject_id?: number;
  isbn?: string;
  cover?: File;
  settings: {
    author?: string;
    difficulty?: string | number;
  };
};
export type UpdateBookPayload = {
  title?: string;
  description?: string;
  cover_image_url?: string;
  language?: string;
  subject_id?: number;
  grade_id?: number;
  isbn?: string;
  year?: number;
  edition?: string;
  settings?: {
    author?: string;
    difficulty?: string | number;
  };
};
