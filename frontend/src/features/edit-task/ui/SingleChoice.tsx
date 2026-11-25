"use client";

import { ChoiceForm } from "./ChoiceForm";
import { taskEditor } from "./TaskEditor";

export const SingleChoice = taskEditor((task) => <ChoiceForm {...task} multiple={false} />);
