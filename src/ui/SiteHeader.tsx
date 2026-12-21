import { useState } from "react";
import { AppearanceSheet } from "./AppearanceSheet";
import { LogoMark } from "./Brand";
import { Icon } from "./Icon";

export type SiteTab = "book" | "films";

/** Brand bar plus the two top-level tabs (the book, the films). Sticky on both pages. */
export function SiteHeader({ active }: { active: SiteTab }) {
  const [appearance, setAppearance] = useState(false);
  return (
    <>
      <div className="site-head">
        <div className="lib-bar">
          <div className="brand"><LogoMark size={30} /><span>نظریه بازی‌ها</span></div>
          <button className="icon-btn" onClick={() => setAppearance(true)} aria-label="نمایش"><Icon name="text" /></button>
        </div>
        <nav className="tabs" aria-label="بخش‌ها">
          <a href="#/" aria-current={active === "book" ? "page" : undefined}><Icon name="book" size={18} /><span>کتاب</span></a>
          <a href="#/films" aria-current={active === "films" ? "page" : undefined}><Icon name="film" size={18} /><span>فیلم‌ها</span></a>
        </nav>
      </div>
      {appearance && <AppearanceSheet onClose={() => setAppearance(false)} />}
    </>
  );
}
