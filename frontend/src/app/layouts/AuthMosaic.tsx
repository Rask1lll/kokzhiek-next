"use client";

import type { CSSProperties } from "react";
import { usePathname } from "@/shared/lib/navigation";
import {
  Bars,
  C,
  Globe,
  Horizon,
  Leaf,
  Letter,
  Orbit,
  Petals,
  Quarters,
  SetSquare,
  Shanyrak,
  Shelf,
  Sound,
  Tulip,
  Wave,
} from "@/shared/ui/mosaic";

const TURNS: Record<string, number> = {
  "/auth/login": 0,
  "/auth/registration": 1,
  "/auth/forgot-password": 2,
};

/** Декор экранов входа: 5x6 на широком экране, одна полоса из шести плиток на телефоне. */
export function AuthMosaic() {
  const pathname = usePathname();
  const style = { "--turn": TURNS[pathname] ?? 0 } as CSSProperties;

  return (
    <div aria-hidden="true" style={style} className="h-full">
      <svg viewBox="0 0 600 100" className="block w-full min-[900px]:hidden">
        <Quarters x={0} y={0} bg={C.coral} a={C.ink} b={C.sun} />
        <Letter x={1} y={0} />
        <Leaf x={2} y={0} />
        <Shanyrak x={3} y={0} />
        <Globe x={4} y={0} />
        <Sound x={5} y={0} />
      </svg>
      <svg
        viewBox="0 0 500 600"
        preserveAspectRatio="xMidYMin slice"
        className="hidden h-full w-full min-[900px]:block"
      >
        <Quarters x={0} y={0} bg={C.coral} a={C.ink} b={C.sun} />
        <Letter x={1} y={0} />
        <Orbit x={2} y={0} />
        <Quarters x={4} y={0} bg={C.sky} a={C.blue} b={C.white} />

        <SetSquare x={0} y={1} />
        <Leaf x={0} y={2} />
        <Sound x={0} y={3} />
        <Horizon x={1} y={1} />
        <Petals x={4} y={1} bg={C.white} fill={C.coral} core={C.ink} />
        <Bars x={4} y={2} />
        <Tulip x={4} y={3} />

        <Shelf x={0} y={4} />
        <Shanyrak x={2} y={4} />
        <Quarters x={3} y={4} bg={C.ice} a={C.leaf} b={C.sun} />
        <Petals x={4} y={4} bg={C.blue} fill={C.sky} core={C.white} />

        <Quarters x={0} y={5} bg={C.ink} a={C.sky} b={C.coral} />
        <Globe x={1} y={5} />
        <Wave x={2} y={5} />
        <Quarters x={4} y={5} bg={C.sun} a={C.coral} b={C.white} />
      </svg>
    </div>
  );
}
