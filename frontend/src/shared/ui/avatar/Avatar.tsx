import { patternTile } from "@/shared/ui/mosaic";

/** Вместо фото у каждого человека своя плитка, она выбирается по id */
export function Avatar({ id, name, className = "size-9" }: { id: number; name?: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`shrink-0 rounded-[10px] ${className}`} role={name ? "img" : undefined} aria-label={name} aria-hidden={!name}>
      {name && <title>{name}</title>}
      {patternTile(id, { x: 0, y: 0 })}
    </svg>
  );
}
