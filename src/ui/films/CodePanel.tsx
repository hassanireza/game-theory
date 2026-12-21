import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import type { Film } from "../../domain/Film";
import { LANGUAGE_LABEL } from "../../domain/Film";
import { highlight, lineCount } from "../../films/highlight";
import { copyText } from "../../lib/clipboard";
import { FaText } from "../../lib/numerals";
import { useMedia } from "../../lib/useMedia";
import { Icon } from "../Icon";
import { Sheet } from "../Sheet";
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

/**
 * Read-only source viewer for a film's project: a file tree (a side column on wide screens, a sheet on phones),
 * line numbers, syntax colours from the site's own tokens, wrap, copy and download.
 */
export function CodePanel({ film }: { film: Film }) {
  const wide = useMedia("(min-width: 1000px)");
  const initial = film.mainFile?.path ?? film.files.find((f) => f.viewable)?.path ?? "";
  const [path, setPath] = useState(initial);
  const file = film.files.find((f) => f.path === path);
  const url = file ? film.fileUrl(file.path) : "";
  const [text, setText] = useState<string | null>(() => cache.get(url) ?? null);
  const [failed, setFailed] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tree, setTree] = useState(false);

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

  const lang = file?.lang ?? "plain";
  const html = useMemo(() => (text === null ? "" : highlight(text, lang)), [text, lang]);
  const lines = text === null ? 0 : lineCount(text);
  const name = path.split("/").pop() ?? path;
  const viewable = film.files.filter((f) => f.viewable).length;

  const copy = async () => {
    if (text !== null && (await copyText(text))) { setCopied(true); window.setTimeout(() => setCopied(false), 1600); }
  };
  const download = () => {
    if (text === null) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    a.download = name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const open = (p: string) => { setPath(p); setTree(false); };

  return (
    <section className="code" aria-label={`کد ${film.title}`} data-wide={wide}>
      {wide && <aside className="code__side"><p className="code__side-h">پروژه</p><FileTree film={film} current={path} onOpen={open} /></aside>}
      <div className="code__main">
        <header className="code__head">
          {wide ? (
            <div className="code__file"><Icon name="code" size={16} /><span className="code__name" dir="ltr">{path}</span></div>
          ) : (
            <button type="button" className="code__file code__file--btn" onClick={() => setTree(true)} aria-label="فهرست فایل‌ها">
              <Icon name="folder" size={16} /><span className="code__name" dir="ltr">{path}</span><Icon name="down" size={16} />
            </button>
          )}
          <div className="code__tools">
            <button type="button" className="pbtn" aria-label="شکستن خط‌ها" aria-pressed={wrap} onClick={() => setWrap((w) => !w)}><Icon name="wrap" size={18} /></button>
            <button type="button" className="pbtn" aria-label={copied ? "کپی شد" : "کپی کد"} onClick={copy}><Icon name={copied ? "check" : "copy"} size={18} /></button>
            <button type="button" className="pbtn" aria-label="دانلود فایل" onClick={download}><Icon name="download" size={18} /></button>
          </div>
        </header>
        <p className="code__meta"><span dir="ltr">{LANGUAGE_LABEL[lang] ?? lang}</span>{lines > 0 && <span>{FaText.digits(lines)} خط</span>}<span>{FaText.digits(viewable)} فایل</span></p>
        <div className="code__body" tabIndex={0} aria-label={`متن ${name}`}>
          {text !== null && <pre className="code__pre" data-wrap={wrap} style={{ "--gw": `${String(lines).length + 1.4}ch` } as CSSProperties} dangerouslySetInnerHTML={{ __html: html }} />}
          {text === null && !failed && <p className="code__status">در حال بارگذاری…</p>}
          {failed && <p className="code__status">بارگذاری این فایل ممکن نشد.</p>}
        </div>
      </div>
      {tree && (
        <Sheet title="فایل‌های پروژه" onClose={() => setTree(false)} tall>
          <FileTree film={film} current={path} onOpen={open} />
        </Sheet>
      )}
    </section>
  );
}
