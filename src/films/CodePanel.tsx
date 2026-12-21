import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import type { Film } from "../../domain/Film";
import { LANGUAGE_LABEL } from "../../domain/Film";
import { highlight, lineCount } from "../../films/highlight";
import { copyText } from "../../lib/clipboard";
import { FaText } from "../../lib/numerals";
import { useMedia } from "../../lib/useMedia";
import { Icon } from "../Icon";
import { FileTree } from "./FileTree";

const cache = new Map<string, string>();
async function loadSource(url: string): Promise<string> {
  const hit = cache.get(url);
  if (hit !== undefined) return hit;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`could not load ${url}`);
  const text = await res.text();
  cache.set(url, text);
  return text;
}

const SIZE_KEY = "gt:code-size";
const SIZES = [10, 11, 12, 13, 14, 15, 16, 18, 20] as const;
const readSize = (): number => {
  try { const n = Number(localStorage.getItem(SIZE_KEY)); return SIZES.includes(n as (typeof SIZES)[number]) ? n : 13; } catch { return 13; }
};
const base = (p: string) => p.split("/").pop() ?? p;

/**
 * A read-only code notebook, built like a phone code editor: open-file tabs, an explorer drawer, a pinned
 * line-number gutter, tap a line to mark it, font size, wrap, copy, download and a status bar.
 * Nothing in it can be edited.
 */
export function CodePanel({ film }: { film: Film }) {
  const wide = useMedia("(min-width: 1000px)");
  const initial = film.mainFile?.path ?? film.files.find((f) => f.viewable)?.path ?? "";
  const [tabs, setTabs] = useState<string[]>(initial ? [initial] : []);
  const [path, setPath] = useState(initial);
  const file = film.files.find((f) => f.path === path);
  const url = file ? film.fileUrl(file.path) : "";
  const [text, setText] = useState<string | null>(() => cache.get(url) ?? null);
  const [failed, setFailed] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [size, setSize] = useState(readSize);
  const [copied, setCopied] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [line, setLine] = useState<number | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const tabRow = useRef<HTMLDivElement>(null);
  const marked = useRef<Element | null>(null);

  useEffect(() => {
    if (!file || !url) return;
    let off = false;
    setFailed(false);
    const hit = cache.get(url);
    if (hit !== undefined) { setText(hit); return; }
    setText(null);
    loadSource(url).then((t) => !off && setText(t)).catch(() => !off && setFailed(true));
    return () => { off = true; };
  }, [url, file]);

  // a new file starts at the top-left with no marked line
  useEffect(() => { body.current?.scrollTo({ top: 0, left: 0 }); marked.current = null; setLine(null); }, [path]);
  // keep the active tab in view
  useEffect(() => {
    const row = tabRow.current, active = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!row || !active) return;
    const a = active.getBoundingClientRect(), r = row.getBoundingClientRect();
    if (a.left < r.left || a.right > r.right) row.scrollBy({ left: a.left + a.width / 2 - (r.left + r.width / 2), behavior: "smooth" });
  }, [path, tabs.length]);
  // Escape closes the explorer drawer first
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setDrawer(false); } };
    addEventListener("keydown", onKey, true);
    return () => removeEventListener("keydown", onKey, true);
  }, [drawer]);

  const lang = file?.lang ?? "plain";
  const html = useMemo(() => (text === null ? "" : highlight(text, lang)), [text, lang]);
  const lines = text === null ? 0 : lineCount(text);
  const viewable = film.files.filter((f) => f.viewable).length;

  const open = useCallback((p: string) => {
    setTabs((t) => (t.includes(p) ? t : [...t, p]));
    setPath(p);
    setDrawer(false);
  }, []);
  const close = (p: string) => {
    setTabs((t) => {
      const next = t.filter((x) => x !== p);
      if (p === path) setPath(next[Math.max(0, t.indexOf(p) - 1)] ?? next[0] ?? "");
      return next.length ? next : t;
    });
  };
  const bump = (d: 1 | -1) => {
    const i = SIZES.indexOf(size as (typeof SIZES)[number]);
    const next = SIZES[Math.min(SIZES.length - 1, Math.max(0, i + d))];
    setSize(next);
    try { localStorage.setItem(SIZE_KEY, String(next)); } catch { /* ignore */ }
  };
  const copy = async () => {
    if (text !== null && (await copyText(text))) { setCopied(true); window.setTimeout(() => setCopied(false), 1600); }
  };
  const download = () => {
    if (text === null) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    a.download = base(path);
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const mark = (e: MouseEvent) => {
    if (window.getSelection()?.toString()) return; // selecting text, not marking
    const ln = (e.target as Element).closest(".ln");
    if (!ln) return;
    marked.current?.classList.remove("is-marked");
    if (marked.current === ln) { marked.current = null; setLine(null); return; }
    ln.classList.add("is-marked");
    marked.current = ln;
    setLine(Number((ln as HTMLElement).dataset.n));
  };

  const tree = <FileTree film={film} current={path} onOpen={open} />;
  return (
    <section className="code" aria-label={`کد ${film.title}`} data-wide={wide} data-drawer={drawer} style={{ "--cs": `${size}px` } as CSSProperties}>
      <aside className="code__side" aria-hidden={!wide && !drawer} inert={!wide && !drawer}>
        <p className="code__side-h"><Icon name="folder" size={16} /><span>پروژه</span></p>
        <div className="code__side-body">{tree}</div>
      </aside>
      {!wide && <button type="button" className="code__scrim" tabIndex={-1} aria-label="بستن فهرست فایل‌ها" onClick={() => setDrawer(false)} />}

      <div className="code__main">
        <div className="code__tabs" role="tablist" aria-label="فایل‌های باز" ref={tabRow}>
          {tabs.map((p) => (
            <div key={p} className="ctab" role="presentation" data-active={p === path}>
              <button type="button" role="tab" aria-selected={p === path} className="ctab__btn" dir="ltr" onClick={() => setPath(p)}>{base(p)}</button>
              {tabs.length > 1 && <button type="button" className="ctab__x" aria-label={`بستن ${base(p)}`} onClick={() => close(p)}><Icon name="close" size={14} /></button>}
            </div>
          ))}
        </div>

        <div className="code__bar">
          {!wide && <button type="button" className="pbtn" aria-label="فهرست فایل‌ها" aria-expanded={drawer} onClick={() => setDrawer((d) => !d)}><Icon name="sidebar" size={19} /></button>}
          <span className="code__path" dir="ltr">{path}</span>
          <div className="code__tools">
            <button type="button" className="pbtn" aria-label="کوچک‌تر" disabled={size <= SIZES[0]} onClick={() => bump(-1)}><Icon name="minus" size={17} /></button>
            <span className="code__size" aria-hidden="true">Aa</span>
            <button type="button" className="pbtn" aria-label="بزرگ‌تر" disabled={size >= SIZES[SIZES.length - 1]} onClick={() => bump(1)}><Icon name="plus" size={17} /></button>
            <button type="button" className="pbtn" aria-label="شکستن خط‌ها" aria-pressed={wrap} onClick={() => setWrap((w) => !w)}><Icon name="wrap" size={18} /></button>
            <button type="button" className="pbtn" aria-label={copied ? "کپی شد" : "کپی کد"} onClick={copy}><Icon name={copied ? "check" : "copy"} size={18} /></button>
            <button type="button" className="pbtn" aria-label="دانلود فایل" onClick={download}><Icon name="download" size={18} /></button>
          </div>
        </div>

        <div className="code__body" ref={body} tabIndex={0} role="region" aria-label={`متن ${base(path)} (فقط‌خواندنی)`} onClick={mark}>
          {text !== null && <pre className="code__pre" data-wrap={wrap} style={{ "--gw": `${String(lines).length + 1.2}ch` } as CSSProperties} dangerouslySetInnerHTML={{ __html: html }} />}
          {text === null && !failed && <p className="code__status-msg">در حال بارگذاری…</p>}
          {failed && <p className="code__status-msg">بارگذاری این فایل ممکن نشد.</p>}
        </div>

        <footer className="code__status">
          <span className="code__ro"><Icon name="file" size={13} />فقط‌خواندنی</span>
          {line !== null && <span>خط {FaText.digits(line)}</span>}
          <span className="code__sp" />
          <span dir="ltr">{LANGUAGE_LABEL[lang] ?? lang}</span>
          {lines > 0 && <span>{FaText.digits(lines)} خط</span>}
          <span>{FaText.digits(viewable)} فایل</span>
        </footer>
      </div>
    </section>
  );
}
