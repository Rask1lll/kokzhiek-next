"use client";

import { ChoiceForm } from "./ChoiceForm";
import { taskEditor } from "./TaskEditor";

export const MultipleChoice = taskEditor((task) => <ChoiceForm {...task} multiple />);
