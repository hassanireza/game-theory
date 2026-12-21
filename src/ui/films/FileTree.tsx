import { useMemo } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { Film, FilmFile } from "../../domain/Film";
import { FaText } from "../../lib/numerals";
import { Icon } from "../Icon";

interface Node { name: string; path: string; file?: FilmFile; children: Node[] }

export function buildTree(files: readonly FilmFile[]): Node[] {
  const root: Node = { name: "", path: "", children: [] };
  for (const file of files) {
    let cur = root;
    const parts = file.path.split("/");
    parts.forEach((name, i) => {
      const path = parts.slice(0, i + 1).join("/");
      let next = cur.children.find((c) => c.name === name && Boolean(c.file) === (i === parts.length - 1));
      if (!next) { next = { name, path, children: [], ...(i === parts.length - 1 ? { file } : {}) }; cur.children.push(next); }
      cur = next;
    });
  }
  const sort = (nodes: Node[]) => {
    nodes.sort((a, b) => Number(Boolean(a.file)) - Number(Boolean(b.file)) || a.name.localeCompare(b.name));
    nodes.forEach((n) => sort(n.children));
  };
  sort(root.children);
  return root.children;
}

const size = (n: number) => (n < 1000 ? `${FaText.digits(n)} بایت` : FaText.bytes(n));

/** The project's source tree. Text files open in the viewer; the rest (audio, images) open in a new tab. */
export function FileTree({ film, current, onOpen }: { film: Film; current: string; onOpen: (path: string) => void }) {
  const tree = useMemo(() => buildTree(film.files), [film.files]);
  const render = (nodes: Node[], depth: number): ReactNode =>
    nodes.map((n) => {
      const pad = { "--d": depth } as CSSProperties;
      if (!n.file) return (
        <li key={n.path}>
          <p className="tree__dir" style={pad} dir="ltr"><Icon name="folder" size={16} /><span>{n.name}</span></p>
          <ul>{render(n.children, depth + 1)}</ul>
        </li>
      );
      const f = n.file;
      return (
        <li key={n.path}>
          {f.viewable ? (
            <button type="button" className="tree__file" style={pad} dir="ltr" aria-current={f.path === current ? "true" : undefined} onClick={() => onOpen(f.path)}>
              <Icon name="file" size={16} /><span className="tree__name">{n.name}</span><small>{size(f.size)}</small>
            </button>
          ) : (
            <a className="tree__file tree__file--ext" style={pad} dir="ltr" href={film.fileUrl(f.path)} target="_blank" rel="noopener">
              <Icon name="file" size={16} /><span className="tree__name">{n.name}</span><small>{size(f.size)}</small><Icon name="external" size={14} />
            </a>
          )}
        </li>
      );
    });
  return <nav className="tree" aria-label="فایل‌های پروژه"><ul>{render(tree, 0)}</ul></nav>;
}
