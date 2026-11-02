import { request } from "@/shared/api";
import type { Subject } from "../model/types";

export const getSubjects = () => request<Subject[]>("/subjects");
