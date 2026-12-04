"use client";

import { useState } from "react";
import type { Widget } from "@/entities/block";
import { Slides, slideWidget } from "../Slides";
import { WidgetView } from "../WidgetView";

export function CarouselView({ widget }: { widget: Widget }) {
  const [current, setCurrent] = useState(0);

  return (
    <div className="w-full">
      <Slides
        count={(widget.data?.slides as number) || 1}
        current={current}
        onChange={setCurrent}
        renderSlide={(index) => {
          const child = slideWidget(widget, index);
          return child && <WidgetView widget={child} />;
        }}
      />
    </div>
  );
}
