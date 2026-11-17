"use client";

import { useState } from "react";
import { ChoiceList } from "./ChoiceList";
import { TaskFooter } from "./TaskFooter";
import { taskView } from "./TaskView";

export const MultipleChoiceView = taskView(
  function MultipleChoice({ widgetId, options, attempt }) {
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    const toggle = (id: number) => {
      setSelectedIds((prev) => (prev.includes(id) ? prev.filter((other) => other !== id) : [...prev, id]));
      attempt.reset();
    };

    return (
      <>
        <ChoiceList
          type="checkbox"
          name={`choice-${widgetId}`}
          options={options}
          isSelected={(id) => selectedIds.includes(id)}
          onSelect={toggle}
        />
        <TaskFooter
          attempt={attempt}
          disabled={selectedIds.length === 0}
          onSubmit={() => attempt.send({ selected_ids: selectedIds })}
        />
      </>
    );
  },
  { isEmpty: (question) => !question.options?.length }
);
