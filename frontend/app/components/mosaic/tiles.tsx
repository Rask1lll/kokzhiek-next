import type { ReactNode } from "react";
import styles from "./mosaic.module.css";

export const C = {
  ink: "#0F1B3D",
  blue: "#1447E6",
  sky: "#8EC5FF",
  ice: "#DCEAFF",
  white: "#FFFFFF",
  sun: "#FFC531",
  coral: "#FF6B4A",
  leaf: "#14805A",
  mint: "#8FE0B5",
};


/** Клетка сетки 100x100; вложенный svg сам обрезает всё, что вышло за край. */
export function Tile({ x, y, w = 1, h = 1, bg, children }: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  bg: string;
  children?: ReactNode;
}) {
  return (
    <svg x={x * 100} y={y * 100} width={w * 100} height={h * 100} viewBox={`0 0 ${w * 100} ${h * 100}`}>
      <rect width={w * 100} height={h * 100} fill={bg} />
      {children}
    </svg>
  );
}

export type At = { x: number; y: number };

/** Главный образ: холмы на горизонте - это страницы раскрытой книги. */
export function Horizon({ x, y }: At) {
  const layers = [C.white, C.ice, C.sky, C.blue, C.ink];
  return (
    <Tile x={x} y={y} w={3} h={3} bg={C.blue}>
      <g className={styles.sun}>
        <circle cx="150" cy="142" r="118" fill="#2F62F5" />
        <circle cx="150" cy="142" r="92" fill={C.coral} />
        <circle cx="150" cy="142" r="66" fill={C.sun} />
      </g>
      {layers.map((fill, i) => (
        <g key={fill} fill={fill} transform={`translate(0 ${i * 19})`}>
          <path d="M0 158C58 134 118 142 150 188V300H0Z" />
          <path d="M300 158C242 134 182 142 150 188V300H300Z" />
        </g>
      ))}
      <path d="M150 188V300" stroke={C.ink} strokeWidth="2" />
    </Tile>
  );
}

export function Letter({ x, y, ch = "Ә", bg = C.white, fill = C.blue }: At & { ch?: string; bg?: string; fill?: string }) {
  return (
    <Tile x={x} y={y} bg={bg}>
      <text x="50" y="80" textAnchor="middle" fontSize="88" fontWeight="800" fill={fill}>
        {ch}
      </text>
    </Tile>
  );
}

export function Orbit({ x, y, w = 2 }: At & { w?: 1 | 2 }) {
  if (w === 1) {
    return (
      <Tile x={x} y={y} bg={C.ink}>
        <g fill="none" stroke={C.sky} strokeWidth="3">
          <ellipse cx="50" cy="50" rx="42" ry="16" />
          <ellipse cx="50" cy="50" rx="42" ry="16" transform="rotate(60 50 50)" />
          <ellipse cx="50" cy="50" rx="42" ry="16" transform="rotate(120 50 50)" />
        </g>
        <circle cx="50" cy="50" r="10" fill={C.sun} />
        <circle cx="92" cy="50" r="6" fill={C.coral} />
        <circle cx="29" cy="14" r="6" fill={C.white} />
      </Tile>
    );
  }
  return (
    <Tile x={x} y={y} w={2} bg={C.ink}>
      <g fill="none" stroke={C.sky} strokeWidth="2">
        <circle cx="100" cy="100" r="44" />
        <circle cx="100" cy="100" r="66" />
        <circle cx="100" cy="100" r="88" />
      </g>
      <circle cx="100" cy="100" r="24" fill={C.sun} />
      <circle cx="69" cy="69" r="7" fill={C.white} />
      <circle cx="157" cy="67" r="11" fill={C.coral} />
      <circle cx="28" cy="50" r="9" fill={C.sky} />
    </Tile>
  );
}

export function Quarters({ x, y, bg, a, b }: At & { bg: string; a: string; b: string }) {
  return (
    <Tile x={x} y={y} bg={bg}>
      <g className={styles.turn}>
        <path d="M0 0H100A100 100 0 0 1 0 100Z" fill={a} />
        <path d="M0 0H50A50 50 0 0 1 0 50Z" fill={b} />
      </g>
    </Tile>
  );
}

export function SetSquare({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.sun}>
      <path d="M14 14V86H86ZM32 57L43 68H32Z" fill={C.ink} fillRule="evenodd" />
    </Tile>
  );
}

export function Petals({ x, y, bg, fill, core }: At & { bg: string; fill: string; core: string }) {
  return (
    <Tile x={x} y={y} bg={bg}>
      <g className={styles.turnBack} fill={fill}>
        {[0, 90, 180, 270].map((angle) => (
          <path
            key={angle}
            d="M50 50V30A22 22 0 0 1 72 8H92V28A22 22 0 0 1 70 50Z"
            transform={`rotate(${angle} 50 50)`}
          />
        ))}
      </g>
      <circle cx="50" cy="50" r="12" fill={core} />
    </Tile>
  );
}

export function Leaf({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.leaf}>
      <path d="M14 86V50A36 36 0 0 1 50 14H86V50A36 36 0 0 1 50 86Z" fill={C.mint} />
      <path d="M14 86L68 32M36 64V40M36 64H60" stroke={C.leaf} strokeWidth="5" fill="none" />
    </Tile>
  );
}

export function Bars({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.ice}>
      <path d="M0 75H25V100H0Z" fill={C.ink} />
      <path d="M25 50H50V100H25Z" fill={C.blue} />
      <path d="M50 25H75V100H50Z" fill={C.coral} />
      <path d="M75 0H100V100H75Z" fill={C.sun} />
    </Tile>
  );
}

export function Sound({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.coral}>
      <g className={styles.turn} fill="none" stroke={C.white} strokeWidth="10">
        <circle cx="0" cy="100" r="25" />
        <circle cx="0" cy="100" r="50" />
        <circle cx="0" cy="100" r="75" />
      </g>
    </Tile>
  );
}

export function Shelf({ x, y }: At) {
  return (
    <Tile x={x} y={y} w={2} bg={C.sky}>
      <path d="M14 20H40V100H14Z" fill={C.ink} />
      <path d="M40 34H60V100H40Z" fill={C.coral} />
      <path d="M60 12H92V100H60Z" fill={C.white} />
      <path d="M92 28H112V100H92Z" fill={C.blue} />
      <path d="M112 40H136V100H112Z" fill={C.sun} />
      <path d="M137 27L160 21L180 97L157 103Z" fill={C.leaf} />
      <path d="M14 34H40M60 28H92M60 36H92M112 54H136" stroke={C.sky} strokeWidth="4" />
    </Tile>
  );
}

/** Шанырак: круглый верх юрты с перекрещёнными жердями. */
export function Shanyrak({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.sun}>
      <g fill="none" stroke={C.ink} strokeWidth="5">
        <circle cx="50" cy="50" r="37" />
        <path d="M39 15Q46 50 39 85M50 13V87M61 15Q54 50 61 85" />
        <path d="M15 39Q50 46 85 39M13 50H87M15 61Q50 54 85 61" />
      </g>
    </Tile>
  );
}

export function Globe({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.blue}>
      <circle cx="50" cy="50" r="38" fill={C.sky} />
      <g fill="none" stroke={C.blue} strokeWidth="4">
        <ellipse cx="50" cy="50" rx="17" ry="38" />
        <path d="M12 50H88M18 31H82M18 69H82" />
      </g>
    </Tile>
  );
}

export function Wave({ x, y }: At) {
  return (
    <Tile x={x} y={y} w={2} bg={C.white}>
      <path d="M0 50A50 50 0 0 1 100 50Z" fill={C.coral} />
      <path d="M100 50A50 50 0 0 0 200 50Z" fill={C.blue} />
      <circle cx="50" cy="50" r="18" fill={C.white} />
      <circle cx="150" cy="50" r="18" fill={C.white} />
    </Tile>
  );
}

export function Tulip({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.ink}>
      <path d="M20 16L36 30L50 12L64 30L80 16V38A30 30 0 0 1 20 38Z" fill={C.coral} />
      <path d="M47 66H53V100H47Z" fill={C.mint} />
      <path d="M50 100A34 34 0 0 1 84 66A34 34 0 0 1 50 100ZM50 100A34 34 0 0 0 16 66A34 34 0 0 0 50 100Z" fill={C.mint} />
    </Tile>
  );
}

/** Домбра */
export function Dombra({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.ink}>
      <path d="M50 94C28 94 20 78 27 64C33 53 45 48 46 34H54C55 48 67 53 73 64C80 78 72 94 50 94Z" fill={C.sun} />
      <path d="M46 6H54V44H46Z" fill={C.coral} />
      <path d="M38 8H46V13H38ZM54 18H62V23H54Z" fill={C.sky} />
      <circle cx="50" cy="66" r="6" fill={C.ink} />
      <path d="M48.500 6V84M51.500 6V84" stroke={C.white} strokeWidth="1" />
      <path d="M40 82H60V86H40Z" fill={C.ink} />
    </Tile>
  );
}

export function OpenBook({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.coral}>
      <path d="M8 26C24 20 40 22 50 34V88C40 77 24 75 8 80Z" fill={C.white} />
      <path d="M92 26C76 20 60 22 50 34V88C60 77 76 75 92 80Z" fill={C.ice} />
      <path d="M18 38C27 36 34 38 41 43M18 51C27 49 34 51 41 56M18 64C27 62 34 64 41 69" stroke={C.ink} strokeWidth="4" fill="none" />
      <path d="M68 23H80V56L74 49L68 56Z" fill={C.sun} />
    </Tile>
  );
}

export function Parabola({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.blue}>
      <path d="M50 0V100M0 76H100" stroke={C.sky} strokeWidth="4" />
      <path d="M16 0Q50 152 84 0" stroke={C.sun} strokeWidth="8" fill="none" />
      <circle cx="50" cy="76" r="8" fill={C.white} />
      <circle cx="28" cy="43" r="6" fill={C.coral} />
      <circle cx="72" cy="43" r="6" fill={C.coral} />
    </Tile>
  );
}

export function Code({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.ink}>
      <path d="M34 24L10 50L34 76M66 24L90 50L66 76" stroke={C.sky} strokeWidth="10" fill="none" />
      <path d="M43 43H57V57H43Z" fill={C.sun} />
    </Tile>
  );
}

export function Flask({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.mint}>
      <path d="M40 12H60V40L86 92H14L40 40Z" fill={C.white} />
      <path d="M29 62H71L86 92H14Z" fill={C.blue} />
      <path d="M34 8H66V16H34Z" fill={C.ink} />
      <circle cx="42" cy="78" r="6" fill={C.sun} />
      <circle cx="59" cy="73" r="4" fill={C.white} />
      <circle cx="50" cy="50" r="5" fill={C.coral} />
    </Tile>
  );
}

export function Mountains({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.sky}>
      <circle cx="74" cy="26" r="15" fill={C.sun} />
      <path d="M-6 100L36 30L78 100Z" fill={C.blue} />
      <path d="M36 30L22 53L30 49L36 56L42 49L50 53Z" fill={C.white} />
      <path d="M44 100L76 52L108 100Z" fill={C.ink} />
      <path d="M76 52L66 67L72 64L76 69L80 64L86 67Z" fill={C.white} />
      <path d="M0 90H100V100H0Z" fill={C.leaf} />
    </Tile>
  );
}

export function Column({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.coral}>
      <path d="M14 14H86V25H14ZM22 29H78V36H22ZM22 74H78V81H22ZM14 85H86V100H14Z" fill={C.white} />
      <path d="M28 36H38V74H28ZM45 36H55V74H45ZM62 36H72V74H62Z" fill={C.ink} />
    </Tile>
  );
}

/** Қошқар мүйіз, бараньи рога. Рисуем цельным, не обрезаем. */
export function QoshqarMuiz({ x, y, bg = C.blue, fill = C.sun }: At & { bg?: string; fill?: string }) {
  return (
    <Tile x={x} y={y} bg={bg}>
      <g fill="none" stroke={fill} strokeWidth="7">
        <path d="M50 92V42A20 20 0 0 1 90 42A14 14 0 0 1 62 42A7 7 0 0 1 76 42" />
        <path d="M50 92V42A20 20 0 0 0 10 42A14 14 0 0 0 38 42A7 7 0 0 0 24 42" />
      </g>
      <path d="M50 66L68 92H32Z" fill={fill} />
    </Tile>
  );
}

export function Yurt({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.sky}>
      <path d="M44 10H56V20H44Z" fill={C.ink} />
      <path d="M12 52A38 36 0 0 1 88 52Z" fill={C.white} />
      <path d="M12 52H88V88H12Z" fill={C.ice} />
      <path d="M12 52H88V62H12Z" fill={C.coral} />
      <path d="M12 62L19.600 52L27.200 62ZM27.200 62L34.800 52L42.400 62ZM57.600 62L65.200 52L72.800 62ZM72.800 62L80.400 52L88 62Z" fill={C.sun} />
      <path d="M42 60H58V88H42Z" fill={C.blue} />
      <path d="M0 88H100V100H0Z" fill={C.leaf} />
    </Tile>
  );
}

export function Alma({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.mint}>
      <path d="M50 34C34 22 10 32 12 58C14 82 34 96 50 88Z" fill={C.coral} />
      <path d="M50 34C66 22 90 32 88 58C86 82 66 96 50 88Z" fill={C.white} />
      <path d="M58 52A9 13 0 0 1 58 74A9 13 0 0 1 58 52Z" fill={C.ink} />
      <path d="M50 30A22 22 0 0 1 72 8A22 22 0 0 1 50 30Z" fill={C.leaf} />
      <path d="M50 36V22" stroke={C.ink} strokeWidth="4" />
    </Tile>
  );
}

/** Тұмар, треугольный оберег */
export function Tumar({ x, y }: At) {
  return (
    <Tile x={x} y={y} bg={C.leaf}>
      <path d="M50 10L92 72H8Z" fill={C.sun} />
      <path d="M50 30L73 63H27Z" fill={C.coral} />
      <circle cx="50" cy="52" r="6" fill={C.white} />
      <path d="M22 72V84M50 72V84M78 72V84" stroke={C.sun} strokeWidth="3" />
      <circle cx="22" cy="87" r="6" fill={C.white} />
      <circle cx="50" cy="87" r="6" fill={C.white} />
      <circle cx="78" cy="87" r="6" fill={C.white} />
    </Tile>
  );
}

type TileOf = (at: At) => ReactNode;

/** У каждого предмета своя плитка, ключ - subject.alias */
const SUBJECTS: Record<string, TileOf> = {
  kazakh_language: (at) => <Letter {...at} />,
  kazakh_literature: (at) => <Dombra {...at} />,
  russian_language: (at) => <Letter {...at} ch="Ж" bg={C.ice} fill={C.ink} />,
  russian_literature: (at) => <OpenBook {...at} />,
  english: (at) => <Letter {...at} ch="W" bg={C.sky} fill={C.ink} />,
  mathematics: (at) => <Bars {...at} />,
  algebra: (at) => <Parabola {...at} />,
  geometry: (at) => <SetSquare {...at} />,
  informatics: (at) => <Code {...at} />,
  physics: (at) => <Orbit {...at} w={1} />,
  chemistry: (at) => <Flask {...at} />,
  biology: (at) => <Leaf {...at} />,
  geography: (at) => <Globe {...at} />,
  natural_science: (at) => <Mountains {...at} />,
  history_kz: (at) => <Shanyrak {...at} />,
  world_history: (at) => <Column {...at} />,
  self_knowledge: (at) => <Petals {...at} bg={C.white} fill={C.coral} core={C.ink} />,
  art: (at) => <Tulip {...at} />,
  music: (at) => <Sound {...at} />,
};

export function subjectTile(alias: string | undefined, at: At) {
  return (SUBJECTS[alias ?? ""] ?? ((p: At) => <Alma {...p} />))(at);
}

const PATTERNS: TileOf[] = [
  (at) => <QoshqarMuiz {...at} />,
  (at) => <Tumar {...at} />,
  (at) => <Tulip {...at} />,
  (at) => <Petals {...at} bg={C.blue} fill={C.sky} core={C.white} />,
  (at) => <Shanyrak {...at} />,
  (at) => <Yurt {...at} />,
  (at) => <Alma {...at} />,
  (at) => <Mountains {...at} />,
];

/** Плитка по числу: одному и тому же id всегда достаётся одна и та же */
export function patternTile(seed: number, at: At) {
  return PATTERNS[Math.abs(Math.trunc(seed)) % PATTERNS.length](at);
}
