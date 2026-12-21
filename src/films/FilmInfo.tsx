import { useState } from "react";
import type { Film } from "../../domain/Film";
import { FILMS_REPO } from "../../films/config";
import { copyText } from "../../lib/clipboard";
import { FaText } from "../../lib/numerals";
import { Env } from "../../films/env";
import { Icon } from "../Icon";

/** Title, one paragraph, tags, a few specs and the command that renders the film. */
export function FilmInfo({ film }: { film: Film }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyText(film.run)) { setCopied(true); window.setTimeout(() => setCopied(false), 1600); }
  };
  const [shared, setShared] = useState(false);
  const share = async () => {
    const url = `${location.origin}${location.pathname}#/films/${film.id}`;
    try { if (navigator.share) { await navigator.share({ title: film.fullTitle, url }); return; } } catch { return; }
    if (await copyText(url)) { setShared(true); window.setTimeout(() => setShared(false), 1600); }
  };
  return (
    <article className="info">
      <p className="info__eyebrow"><span>فیلم {film.number}</span><span>{film.year}</span><span>{film.durationLabel}</span><span><bdi>{film.languageLabel}</bdi></span></p>
      <h2 className="info__title">{film.title}</h2>
      {film.titleEn && <p className="info__en">{film.titleEn}</p>}
      {film.subtitle && <p className="info__subtitle">{film.subtitle}</p>}
      {film.blurb && <p className="info__blurb">{film.blurb}</p>}

      {film.tags.length > 0 && <ul className="info__tags" aria-label="برچسب‌ها">{film.tags.map((t) => <li key={t} dir="auto">{t}</li>)}</ul>}

      <dl className="info__specs">
        {film.specs.map((s) => <div key={s.label}><dt>{s.label}</dt><dd dir="auto">{s.value}</dd></div>)}
        <div><dt>حجم فایل</dt><dd>{FaText.bytes(film.videoBytes)}</dd></div>
      </dl>

      {film.run && (
        <div className="info__run">
          <code dir="ltr"><span aria-hidden="true">$ </span>{film.run}</code>
          <button type="button" className="pbtn" aria-label={copied ? "کپی شد" : "کپی دستور"} onClick={copy}><Icon name={copied ? "check" : "copy"} size={18} /></button>
        </div>
      )}
      <div className="info__links">
      <button type="button" className="info__repo" onClick={share}><Icon name={shared ? "check" : "share"} size={18} /><span>{shared ? "پیوند کپی شد" : "اشتراک‌گذاری"}</span></button>
      <a className="info__repo" href={`${FILMS_REPO}/tree/main/${film.codePath}`} rel="noopener"><Icon name="github" size={18} /><span>کد کامل در GitHub</span><Icon name="external" size={16} /></a>
      </div>
      {Env.hoverCapable && <p className="info__keys">فاصله: پخش · ← → : ۵ ثانیه · [ ] : فیلم قبلی/بعدی · , . : فریم · Esc: بستن</p>}
    </article>
  );
}
