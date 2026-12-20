/**
 * Builds public/downloads/game-theory.epub (EPUB 3, Farsi, right-to-left, reflowable).
 *   npm run build:downloads    (or)   npx tsx scripts/build-epub.ts
 * Reads the same JSON content as the web app, so new topics appear in the EPUB automatically.
 */
import JSZip from "jszip";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { Book } from "../src/domain/Book.ts";
import type { BookData, ContentNode, TopicData } from "../src/domain/types.ts";
import { FaText } from "../src/lib/numerals.ts";

const meta: BookData = JSON.parse(readFileSync("content/book.json", "utf8"));
const topics: TopicData[] = readdirSync("content/topics").filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync("content/topics/" + f, "utf8")));
const book = new Book(meta, topics);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s: string) => esc(s).replace(/"/g, "&quot;");

function ser(n: ContentNode): string {
  if (n.x !== undefined) return esc(n.x);
  const tag = n.t ?? "div";
  const attrs: string[] = [];
  if (n.c) attrs.push(`class="${escAttr(n.c)}"`);
  if (tag === "svg") attrs.push('xmlns="http://www.w3.org/2000/svg"', 'aria-hidden="true"', 'focusable="false"');
  for (const [k, v] of Object.entries(n.a ?? {})) if (!(tag === "svg" && (k === "width" || k === "height"))) attrs.push(`${k}="${escAttr(v)}"`);
  const kids = (n.k ?? []).map(ser).join("");
  return kids ? `<${tag}${attrs.length ? " " + attrs.join(" ") : ""}>${kids}</${tag}>` : `<${tag}${attrs.length ? " " + attrs.join(" ") : ""}/>`;
}

const doc = (title: string, body: string, cls = "") => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="fa" xml:lang="fa" dir="rtl">
<head><meta charset="utf-8"/><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="css/epub.css"/></head>
<body dir="rtl"${cls ? ` class="${cls}"` : ""}>
${body}
</body>
</html>`;

interface Item { id: string; href: string; title: string; type: string; props?: string }
const items: Item[] = [];
const files: Record<string, string | Buffer> = {};
const add = (id: string, href: string, title: string, xhtml: string, props?: string) => { items.push({ id, href, title, type: "application/xhtml+xml", props }); files["OEBPS/" + href] = xhtml; };

// cover
files["OEBPS/images/cover.png"] = readFileSync("assets/cover.png");
add("cover", "cover.xhtml", "جلد", doc("جلد", `<div class="coverimg"><img src="images/cover.png" alt="جلد کتاب ${esc(meta.titleFa)}"/></div>`), undefined);

// title page
const tips = [
  "هر مبحث چهار صفحه دارد: معرفی، قاعده، بهترین و بدترین حرکت، و مثالی از زندگی.",
  "مباحث بر اساس شماره‌شان چیده شده‌اند و می‌توانید هر کدام را جداگانه بخوانید.",
  "نسخه‌ی تعاملی با ورق‌زدنِ واقعی: github.com/theorygambit/gameTheory",
];
add("title", "title.xhtml", meta.titleFa, doc(meta.titleFa, `<section class="pg fm" epub:type="titlepage"><div class="runhead">GAME THEORY</div><h1>${esc(meta.titleFa)}</h1><div class="en-title">${esc(meta.titleEn)}</div><div class="rule"></div><p class="lead">${esc(meta.descriptionFa)}</p><ol>${tips.map((t, i) => `<li><b>${FaText.digits(i + 1)}</b>${esc(t)}</li>`).join("")}</ol><p class="runhead" style="margin-top:2em">${esc(meta.author)} · ${esc("ویراست " + FaText.digits(1))}</p></section>`));

const nav: { href: string; title: string; kids: { href: string; title: string }[] }[] = [];
for (const part of book.parts) {
  const pid = `part-${part.id}`;
  add(pid, `${pid}.xhtml`, part.titleFa, doc(part.titleFa, `<section class="pg fm" epub:type="part" id="top"><div class="runhead">PART ${part.index + 1} · ${esc(part.titleEn)}</div><div class="partno">${FaText.digits(part.index + 1)}</div><h1>${esc(part.titleFa)}</h1><div class="rule"></div><ul class="parttopics">${part.topics.map((t) => `<li><b>${t.label}</b>${esc(t.titleFa)}</li>`).join("")}</ul></section>`));
  const entry = { href: `${pid}.xhtml`, title: `بخش ${FaText.digits(part.index + 1)}: ${part.titleFa}`, kids: [] as { href: string; title: string }[] };
  for (const t of part.topics) {
    const body = t.pages.map((p, i) => `<section class="pg" ${i === 0 ? 'id="top" epub:type="chapter"' : ""}>${i === 0 ? `<div class="runhead">GAME THEORY / ${t.number}${t.suffix}</div>` : ""}${ser(p.main)}</section>`).join("\n");
    add(t.id, `topics/${t.id}.xhtml`, t.titleFa, doc(t.titleFa, body).replace(/href="css\//, 'href="../css/').replace(/src="images\//g, 'src="../images/'));
    entry.kids.push({ href: `topics/${t.id}.xhtml`, title: `${t.label} · ${t.titleFa}` });
  }
  nav.push(entry);
}

// navigation
const navXhtml = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="fa" xml:lang="fa" dir="rtl">
<head><meta charset="utf-8"/><title>فهرست</title><link rel="stylesheet" type="text/css" href="css/epub.css"/></head>
<body dir="rtl"><nav epub:type="toc" id="toc"><h1>فهرست</h1><ol>
<li><a href="title.xhtml">${esc(meta.titleFa)}</a></li>
${nav.map((p) => `<li><a href="${p.href}">${esc(p.title)}</a><ol>${p.kids.map((k) => `<li><a href="${k.href}">${esc(k.title)}</a></li>`).join("")}</ol></li>`).join("\n")}
</ol></nav>
<nav epub:type="landmarks" hidden="hidden"><ol><li><a epub:type="cover" href="cover.xhtml">جلد</a></li><li><a epub:type="bodymatter" href="title.xhtml">آغاز کتاب</a></li></ol></nav>
</body></html>`;
files["OEBPS/nav.xhtml"] = navXhtml;

let order = 0;
const ncxPoints: string[] = [];
const ncx = (title: string, href: string) => `<navPoint id="n${++order}" playOrder="${order}"><navLabel><text>${esc(title)}</text></navLabel><content src="${href}"/></navPoint>`;
ncxPoints.push(ncx(meta.titleFa, "title.xhtml"));
for (const p of nav) { const kids = p.kids.map((k) => ncx(k.title, k.href)).join(""); const head = ncx(p.title, p.href); ncxPoints.push(head.replace("</navPoint>", kids + "</navPoint>")); }
const uuid = (() => { const h = createHash("sha1").update("game-theory:" + meta.repository).digest("hex"); return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; })();
files["OEBPS/toc.ncx"] = `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="fa" dir="rtl"><head><meta name="dtb:uid" content="urn:uuid:${uuid}"/><meta name="dtb:depth" content="2"/></head><docTitle><text>${esc(meta.titleFa)}</text></docTitle><navMap>${ncxPoints.join("")}</navMap></ncx>`;

files["OEBPS/css/epub.css"] = readFileSync("scripts/epub.css", "utf8");
const fonts = ["Vazirmatn-Regular.ttf", "Vazirmatn-SemiBold.ttf", "Vazirmatn-ExtraBold.ttf"];
for (const f of fonts) files["OEBPS/fonts/" + f] = readFileSync("assets/epub-fonts/" + f);

const modified = new Date().toISOString().replace(/\.\d+Z$/, "Z");
const manifest = [
  `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
  `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
  `<item id="css" href="css/epub.css" media-type="text/css"/>`,
  `<item id="cover-image" href="images/cover.png" media-type="image/png" properties="cover-image"/>`,
  ...fonts.map((f, i) => `<item id="font${i}" href="fonts/${f}" media-type="font/ttf"/>`),
  ...items.map((i) => `<item id="${i.id}" href="${i.href}" media-type="${i.type}"${i.props ? ` properties="${i.props}"` : ""}/>`),
].join("\n    ");
const spine = items.map((i) => `<itemref idref="${i.id}"${i.id === "cover" ? ' linear="yes"' : ""}/>`).join("\n    ");
files["OEBPS/content.opf"] = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="fa" dir="rtl">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">urn:uuid:${uuid}</dc:identifier>
    <dc:title>${esc(meta.titleFa)}</dc:title>
    <dc:language>fa</dc:language>
    <dc:creator>${esc(meta.author)}</dc:creator>
    <dc:publisher>${esc(meta.author)}</dc:publisher>
    <dc:description>${esc(meta.descriptionFa)}</dc:description>
    <dc:subject>نظریه بازی‌ها</dc:subject>
    <meta property="dcterms:modified">${modified}</meta>
    <meta name="cover" content="cover-image"/>
    <meta property="schema:accessMode">textual</meta>
    <meta property="schema:accessMode">visual</meta>
    <meta property="schema:accessModeSufficient">textual</meta>
    <meta property="schema:accessibilityFeature">readingOrder</meta>
    <meta property="schema:accessibilityHazard">none</meta>
    <meta property="schema:accessibilitySummary">متن فارسی راست‌به‌چپ و قابل بزرگ‌کردن؛ تصاویر تزئینی و خطی‌اند و برای فهم متن لازم نیستند.</meta>
  </metadata>
  <manifest>
    ${manifest}
  </manifest>
  <spine toc="ncx" page-progression-direction="rtl">
    ${spine}
  </spine>
  <guide><reference type="cover" title="جلد" href="cover.xhtml"/></guide>
</package>`;

const zip = new JSZip();
zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
zip.file("META-INF/container.xml", `<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);
for (const [p, c] of Object.entries(files)) zip.file(p, c);
mkdirSync("public/downloads", { recursive: true });
const out = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 9 }, mimeType: "application/epub+zip" });
writeFileSync("public/downloads/game-theory.epub", out);
console.log(`epub: ${(out.length / 1e6).toFixed(2)} MB, ${items.length} documents`);
