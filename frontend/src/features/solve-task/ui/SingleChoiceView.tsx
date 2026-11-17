"use client";

import { useState } from "react";
import { ChoiceList } from "./ChoiceList";
import { TaskFooter } from "./TaskFooter";
import { taskView } from "./TaskView";

export const SingleChoiceView = taskView(
  function SingleChoice({ widgetId, options, attempt }) {
    const [selectedId, setSelectedId] = useState<number | null>(null);

    return (
      <>
        <ChoiceList
          type="radio"
          name={`choice-${widgetId}`}
          options={options}
          isSelected={(id) => selectedId === id}
          onSelect={(id) => {
            setSelectedId(id);
            attempt.reset();
          }}
        />
        <TaskFooter
          attempt={attempt}
          disabled={selectedId === null}
          onSubmit={() => attempt.send({ selected_id: selectedId })}
        />
      </>
    );
  },
  { isEmpty: (question) => !question.options?.length }
);
