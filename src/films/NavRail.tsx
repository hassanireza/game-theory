import { useEffect, useRef } from "react";
import type { FilmCatalog } from "../../domain/Film";

/** A horizontal strip of every film so you can hop anywhere without closing. */
export function NavRail({ catalog, currentId, onPick }: { catalog: FilmCatalog; currentId: string; onPick: (id: string) => void }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const rail = ref.current;
    const active = rail?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!rail || !active) return;
    // scroll only this strip (scrollIntoView would also scroll the theater), and stay direction-agnostic for RTL
    const a = active.getBoundingClientRect(), r = rail.getBoundingClientRect();
    rail.scrollBy({ left: a.left + a.width / 2 - (r.left + r.width / 2), behavior: "smooth" });
  }, [currentId]);
  return (
    <nav className="rail" aria-label="همه‌ی فیلم‌ها">
      <p className="rail__label">همه‌ی فیلم‌ها</p>
      <ul className="rail__list" ref={ref}>
        {catalog.films.map((f) => (
          <li key={f.id}>
            <button type="button" className="rail__item" aria-current={f.id === currentId ? "true" : undefined} aria-label={`${f.number}، ${f.fullTitle}`} onClick={() => onPick(f.id)}>
              <img src={f.posterUrl} alt="" loading="lazy" decoding="async" draggable={false} style={{ objectPosition: `${f.focus}% 50%` }} />
              <span className="rail__num">{f.number}</span>
              <span className="rail__name">{f.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
