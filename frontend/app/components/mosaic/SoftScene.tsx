import styles from "./scenes.module.css";

/** Бледная степь. Все тона близкие, чтобы картинка не спорила с тем, что лежит сверху. */
const S = {
  sky: "#eaf3ff",
  far: "#dbe9ff",
  mid: "#cfe1fe",
  near: "#c1d8fc",
  bird: "#a9c6f4",
  sun: "#ffdf8f",
  glow: "#fff0c7",
  white: "#fff",
};

function Peak({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-150 0L0 -150L150 0Z" fill={fill} />
      <path d="M0 -150L-46 -104L-24 -112L-6 -94L12 -110L26 -98L46 -104Z" fill={S.white} />
    </g>
  );
}

/** Облако с завитком, как в орнаменте */
function Cloud({ x, y, s, wait }: { x: number; y: number; s: number; wait: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={styles.drift} style={{ animationDelay: `${wait}s` }} fill="none" stroke={S.white} strokeWidth="9" strokeLinecap="round">
        <path d="M-70 0H64A17 17 0 1 0 47 -17A8 8 0 0 0 60 -14" />
        <path d="M-20 -1A25 25 0 1 1 26 -24A11 11 0 1 1 8 -22" />
      </g>
    </g>
  );
}

function Eagle({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className={styles.glide}
        fill={S.bird}
        d="M0 -8Q6 -8 7 -3C22 -22 48 -30 84 -22L74 -15L80 -12L66 -7L70 -3L54 0C36 2 20 8 6 12L14 32H-14L-6 12C-20 8 -36 2 -54 0L-70 -3L-66 -7L-80 -12L-74 -15L-84 -22C-48 -30 -22 -22 -7 -3Q-6 -8 0 -8Z"
      />
    </g>
  );
}

/** Шапка списка книг: солнце встаёт из раскрытой книги. Рисунок справа, слева место для заголовка. */
export function SoftHero({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1216 208" preserveAspectRatio="xMaxYMax slice" className={className} aria-hidden="true">
      <rect width="1216" height="208" fill="#e1edff" />
      <circle cx="930" cy="140" r="112" fill={S.glow} />
      <g className={styles.rise}>
        <circle cx="930" cy="140" r="76" fill={S.sun} />
      </g>
      <Peak x={700} y={172} s={0.72} fill={S.mid} />
      <Peak x={1120} y={172} s={0.86} fill={S.mid} />
      <Cloud x={600} y={64} s={0.46} wait={-8} />
      <Cloud x={1010} y={34} s={0.42} wait={-16} />
      <Eagle x={800} y={52} s={0.42} />
      <path d="M440 208C600 120 830 116 930 176C1030 116 1140 120 1260 150V208Z" fill={S.near} />
      <path d="M400 208C600 140 830 134 930 192C1030 134 1140 138 1260 166V208Z" fill="#d6e6ff" />
      <path d="M380 208C600 160 830 152 930 207C1030 152 1140 156 1260 182V208Z" fill="#f3f8ff" />
    </svg>
  );
}

/** Фон страниц с книгой. Стоит на месте, пока содержимое прокручивается. */
export function SoftBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 print:hidden" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" className="size-full">
        <rect width="1440" height="900" fill={S.sky} />
        <circle cx="1330" cy="300" r="150" fill="#f8f5e9" />
        <circle cx="1330" cy="300" r="98" fill="#fff0cd" />
        <Cloud x={62} y={190} s={0.5} wait={-6} />
        <Cloud x={1376} y={124} s={0.5} wait={-15} />
        <Eagle x={54} y={330} s={0.42} />
        <Peak x={40} y={680} s={1.5} fill={S.far} />
        <Peak x={1400} y={680} s={1.8} fill={S.far} />
        <path d="M0 660C260 590 560 600 720 690C880 600 1180 590 1440 660V900H0Z" fill={S.mid} />
        <path d="M0 750C260 680 560 690 720 780C880 690 1180 680 1440 750V900H0Z" fill="#dce9ff" />
        <path d="M0 830C260 770 560 780 720 860C880 780 1180 770 1440 830V900H0Z" fill={S.white} opacity="0.7" />
      </svg>
    </div>
  );
}
