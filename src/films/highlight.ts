/**
 * A small, dependency-free syntax highlighter for the source viewer.
 * It tokenises the whole file (so strings and comments may span lines), then emits one
 * `<span class="ln" data-n="…">` per line. Output is HTML-escaped: safe for innerHTML.
 */

type Cls = "kw" | "str" | "com" | "num" | "fn" | "ty" | "prop";
interface Rule {
  re: RegExp;
  /** a fixed class, null for plain text, or a function that classifies the match */
  cls: Cls | null | ((m: RegExpExecArray, src: string) => Cls | null);
  /** the match must start at the beginning of a line */
  bol?: boolean;
  /** per-capture-group classes (groups must tile the whole match) */
  groups?: (Cls | null)[];
}
interface Token { cls: Cls | null; text: string }

const words = (list: string) => new Set(list.split(/\s+/).filter(Boolean));
const y = (re: RegExp) => new RegExp(re.source, re.flags.includes("y") ? re.flags : re.flags + "y");

const PY_KW = words("and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield True False None self cls");
const JS_KW = words("break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new of return static super switch this throw try typeof var void while with yield async await true false null undefined get set");
const TS_KW = new Set([...JS_KW, ...words("interface type enum implements public private protected readonly as namespace declare abstract override keyof")]);
const SH_KW = words("if then else elif fi for while do done case esac function in return export local source echo cd exit");
const C_KW = words("if else for while do return break continue struct uniform varying attribute precision highp mediump lowp in out inout const void float int bool vec2 vec3 vec4 mat2 mat3 mat4 sampler2D");

const ident = (kw: Set<string>, caps = true): Rule => ({
  re: y(/[A-Za-z_$][\w$]*/),
  cls: (m, src) => {
    const w = m[0];
    if (kw.has(w)) return "kw";
    if (src[m.index + w.length] === "(") return "fn";
    return caps && /^[A-Z][a-z0-9]/.test(w) ? "ty" : null;
  },
});
const num: Rule = { re: y(/0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?/), cls: "num" };

const RULES: Record<string, Rule[]> = {
  python: [
    { re: y(/#[^\n]*/), cls: "com" },
    { re: y(/[rRbBfFuU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/), cls: "str" },
    { re: y(/@[A-Za-z_][\w.]*/), cls: "fn" },
    { re: y(/(def|class)(\s+)([A-Za-z_]\w*)/), cls: null, groups: ["kw", null, "fn"] },
    num,
    ident(PY_KW),
  ],
  javascript: [
    { re: y(/\/\/[^\n]*/), cls: "com" },
    { re: y(/\/\*[\s\S]*?\*\//), cls: "com" },
    { re: y(/`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/), cls: "str" },
    { re: y(/(function)(\s+)([A-Za-z_$][\w$]*)/), cls: null, groups: ["kw", null, "fn"] },
    { re: y(/(class)(\s+)([A-Za-z_$][\w$]*)/), cls: null, groups: ["kw", null, "ty"] },
    num,
    ident(JS_KW),
  ],
  typescript: [
    { re: y(/\/\/[^\n]*/), cls: "com" },
    { re: y(/\/\*[\s\S]*?\*\//), cls: "com" },
    { re: y(/`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/), cls: "str" },
    { re: y(/(function)(\s+)([A-Za-z_$][\w$]*)/), cls: null, groups: ["kw", null, "fn"] },
    { re: y(/(class|interface|type|enum)(\s+)([A-Za-z_$][\w$]*)/), cls: null, groups: ["kw", null, "ty"] },
    num,
    ident(TS_KW),
  ],
  json: [
    { re: y(/"(?:\\.|[^"\\\n])*"(?=\s*:)/), cls: "prop" },
    { re: y(/"(?:\\.|[^"\\\n])*"/), cls: "str" },
    { re: y(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/), cls: "num" },
    { re: y(/\b(?:true|false|null)\b/), cls: "kw" },
  ],
  html: [
    { re: y(/<!--[\s\S]*?-->/), cls: "com" },
    { re: y(/<!?\/?[A-Za-z][\w:-]*/), cls: "kw" },
    { re: y(/"[^"]*"|'[^']*'/), cls: "str" },
    { re: y(/[A-Za-z_:][\w:.-]*(?=\s*=)/), cls: "prop" },
  ],
  css: [
    { re: y(/\/\*[\s\S]*?\*\//), cls: "com" },
    { re: y(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/), cls: "str" },
    { re: y(/@[\w-]+/), cls: "kw" },
    { re: y(/--[\w-]+|[a-z-]+(?=\s*:(?!:))/), cls: "prop" },
    { re: y(/#[\da-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|r?em|%|vh|vw|dvh|ms|s|deg|fr|ch)?/), cls: "num" },
  ],
  shell: [
    { re: y(/#[^\n]*/), cls: "com" },
    { re: y(/"(?:\\.|[^"\\])*"|'[^']*'/), cls: "str" },
    { re: y(/\$\{?[A-Za-z_]\w*\}?/), cls: "ty" },
    num,
    { re: y(/[A-Za-z_][\w-]*/), cls: (m) => (SH_KW.has(m[0]) ? "kw" : null) },
  ],
  yaml: [
    { re: y(/#[^\n]*/), cls: "com" },
    { re: y(/"(?:\\.|[^"\\\n])*"|'[^'\n]*'/), cls: "str" },
    { re: y(/[A-Za-z_][\w.-]*(?=\s*:(?:\s|$))/), cls: "prop" },
    { re: y(/\b(?:true|false|null|yes|no)\b/), cls: "kw" },
    num,
  ],
  markdown: [
    { re: y(/```[\s\S]*?```/), cls: "str" },
    { re: y(/#{1,6}[ \t][^\n]*/), cls: "kw", bol: true },
    { re: y(/`[^`\n]+`/), cls: "str" },
    { re: y(/(?:[-*+]|\d+\.)(?=[ \t])/), cls: "ty", bol: true },
  ],
  glsl: [
    { re: y(/\/\/[^\n]*/), cls: "com" },
    { re: y(/\/\*[\s\S]*?\*\//), cls: "com" },
    num,
    ident(C_KW, false),
  ],
};
RULES.plain = [];

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function tokenize(code: string, lang: string): Token[] {
  const rules = RULES[lang] ?? RULES.plain;
  const out: Token[] = [];
  const push = (cls: Cls | null, text: string) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.cls === cls) last.text += text;
    else out.push({ cls, text });
  };
  let pos = 0;
  while (pos < code.length) {
    let hit = false;
    for (const rule of rules) {
      if (rule.bol && pos > 0 && code[pos - 1] !== "\n") continue;
      rule.re.lastIndex = pos;
      const m = rule.re.exec(code);
      if (!m || m.index !== pos || m[0].length === 0) continue;
      if (rule.groups) {
        for (let g = 0; g < rule.groups.length; g++) push(rule.groups[g], m[g + 1] ?? "");
      } else {
        push(typeof rule.cls === "function" ? rule.cls(m, code) : rule.cls, m[0]);
      }
      pos += m[0].length;
      hit = true;
      break;
    }
    if (!hit) {
      // consume a run of plain characters up to the next likely token start
      const next = /[^\s\w]|\w+|\s+/y;
      next.lastIndex = pos;
      const piece = next.exec(code)?.[0] ?? code[pos];
      push(null, piece);
      pos += piece.length;
    }
  }
  return out;
}

/** Number of lines in `code` (a trailing newline does not add an empty last line). */
export function lineCount(code: string): number {
  const n = code.split("\n").length;
  return code.endsWith("\n") ? n - 1 : n;
}

/** HTML for the viewer: one `.ln` span per line, tokens wrapped in `.t-*` spans. */
export function highlight(code: string, lang: string): string {
  const text = code.replace(/\r\n?/g, "\n");
  const lines: string[] = [""];
  for (const t of tokenize(text, lang)) {
    const parts = t.text.split("\n");
    parts.forEach((part, i) => {
      if (i > 0) lines.push("");
      if (part) lines[lines.length - 1] += t.cls ? `<span class="t-${t.cls}">${escapeHtml(part)}</span>` : escapeHtml(part);
    });
  }
  if (text.endsWith("\n")) lines.pop();
  return lines.map((l, i) => `<span class="ln" data-n="${i + 1}">${l}</span>`).join("");
}
