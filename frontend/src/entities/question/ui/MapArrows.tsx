"use client";

import Xarrow from "react-xarrows";
import type { MapArrow } from "../lib/conceptMap";

type MapArrowsProps = {
  arrows: MapArrow[];
  color: string;
  /** Клетки разных карт на странице не должны иметь одинаковый id, иначе стрелки уходят в чужую */
  prefix: string;
};

export function MapArrows({ arrows, color, prefix }: MapArrowsProps) {
  return arrows
    .filter((arrow) => arrow.from && arrow.to)
    .map((arrow) => (
      <Xarrow
        key={arrow.id}
        start={prefix + arrow.from}
        end={prefix + arrow.to}
        path="straight"
        strokeWidth={2}
        headSize={6}
        color={color}
      />
    ));
}
