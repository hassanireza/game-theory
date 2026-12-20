import { useMemo, useState } from "react";
import downloads from "virtual:catalog/downloads";
import { book } from "../domain/catalog";
import { FaText } from "../lib/numerals";
import { useStore } from "../lib/Store";
import { progress, router } from "../app/services";
import { Router } from "../lib/Router";
import { AppearanceSheet } from "./AppearanceSheet";
import { BookCover, LogoMark } from "./Brand";
import { Icon } from "./Icon";

const BASE = "downloads/";
export const DOWNLOAD_FILES = { pdf: "game-theory-print-a5.pdf", epub: "game-theory.epub" } as const;

export function Library() {
  const p = useStore(progress);
  const [q, setQ] = useState("");
  const [showAppearance, setShowAppearance] = useState(false);
  const last = p.position ? book.page(p.position) : undefined;
  const resume = last && last.kind !== "title" ? last : undefined;
  const readKey = resume ? resume.key : book.startPage.key;
  const read = Object.keys(p.visited).filter((k) => book.page(k)).length;

  const parts = useMemo(
    () => book.parts.map((part) => ({ part, topics: part.topics.filter((t) => t.matches(q)) })).filter((x) => x.topics.length),
    [q],
  );

  return (
    <main className="library">
      <header className="lib-bar">
        <div className="brand"><LogoMark size={30} /><span>نظریه بازی‌ها</span></div>
        <button className="icon-btn" onClick={() => setShowAppearance(true)} aria-label="نمایش"><Icon name="text" /></button>
      </header>

      <section className="hero">
        <BookCover className="hero-cover" />
        <div className="hero-text">
          <p className="eyebrow">{book.meta.titleEn} · {book.meta.author}</p>
          <h1>{book.meta.titleFa}</h1>
          <p className="desc">{book.meta.descriptionFa}</p>
          <dl className="facts">
            <div><dt>مبحث</dt><dd>{FaText.digits(book.topics.length)}</dd></div>
            <div><dt>صفحه</dt><dd>{FaText.digits(book.topics.reduce((n, t) => n + t.pageCount, 0))}</dd></div>
            <div><dt>زبان</dt><dd>فارسی</dd></div>
          </dl>
          <a className="btn primary" href={Router.href({ name: "read", key: readKey })}>
            <Icon name="book" />
            <span>{resume ? "ادامه‌ی خواندن" : "شروع خواندن"}</span>
            {resume?.topic && <small>{resume.topic.titleFa} · صفحه {FaText.digits(resume.topicPage + 1)}</small>}
          </a>
          {read > 0 && (
            <div className="meter" aria-label={`${FaText.digits(read)} صفحه خوانده شده`}>
              <i style={{ width: `${Math.min(100, (read / book.pageCount) * 100)}%` }} />
            </div>
          )}
        </div>
      </section>

      <section className="downloads" aria-labelledby="dl-h">
        <h2 id="dl-h" className="section-h"><span>نسخه‌های دانلودی</span></h2>
        <div className="dl-grid">
          <a className="dl" href={BASE + DOWNLOAD_FILES.epub} download>
            <Icon name="download" />
            <b>EPUB</b>
            <span>برای کتاب‌خوان‌ها و اپ «کتاب‌ها»ی آیفون؛ راست‌به‌چپ و با متن قابل بزرگ‌کردن</span>
            {downloads.epub ? <small>{FaText.bytes(downloads.epub)}</small> : null}
          </a>
          <a className="dl" href={BASE + DOWNLOAD_FILES.pdf} download>
            <Icon name="download" />
            <b>PDF چاپی</b>
            <span>قطع A5 افقی؛ هر برگ دو صفحه، سیاه روی سفید، آماده‌ی چاپ</span>
            {downloads.pdf ? <small>{FaText.bytes(downloads.pdf)}</small> : null}
          </a>
        </div>
      </section>

      <section className="contents" aria-labelledby="toc-h">
        <h2 id="toc-h" className="section-h"><span>فهرست مباحث</span></h2>
        <label className="search">
          <Icon name="search" size={20} />
          <input type="search" inputMode="search" placeholder="جستجو در مباحث…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="جستجو در مباحث" />
        </label>
        {parts.length === 0 && <p className="empty">مبحثی پیدا نشد.</p>}
        {parts.map(({ part, topics }) => (
          <div className="lib-part" key={part.id}>
            <h3><span className="pn">{FaText.digits(part.index + 1)}</span><span>{part.titleFa}</span><em>{part.titleEn}</em></h3>
            <ul>
              {topics.map((t) => {
                const seen = p.visited ? progressCount(p.visited, t.id, t.pageCount) : 0;
                return (
                  <li key={t.id}>
                    <a className="lib-row" href={Router.href({ name: "read", key: `${t.id}:0` })}>
                      <b>{t.label}</b>
                      <span className="names"><span className="fa">{t.titleFa}</span><span className="en">{t.titleEn}</span></span>
                      <span className="pips small" aria-label={`${FaText.digits(seen)} از ${FaText.digits(t.pageCount)} صفحه خوانده شده`}>
                        {Array.from({ length: t.pageCount }, (_, i) => <i key={i} className={p.visited[`${t.id}:${i}`] ? "on" : ""} />)}
                      </span>
                      <Icon name="chevron" size={18} className="go" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <footer className="colophon">
        <LogoMark size={36} />
        <p>ساخته‌شده در <b>Atelier Aura</b> · حروف: وزیرمتن (OFL)</p>
        <a href={book.meta.repository} rel="noopener" className="gh"><Icon name="github" size={18} /><span>github.com/theorygambit/gameTheory</span></a>
        <small>نسخه‌ی {FaText.digits(book.meta.version)}</small>
      </footer>
      {showAppearance && <AppearanceSheet onClose={() => setShowAppearance(false)} />}
    </main>
  );
}

function progressCount(visited: Record<string, 1>, slug: string, n: number) {
  let c = 0;
  for (let i = 0; i < n; i++) if (visited[`${slug}:${i}`]) c++;
  return c;
}
