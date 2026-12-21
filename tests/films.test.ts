import test from "node:test";
import assert from "node:assert/strict";
import { FilmCatalog } from "../src/domain/Film.ts";
import { MasonryLayout } from "../src/lib/MasonryLayout.ts";
import { highlight, lineCount, tokenize } from "../src/films/highlight.ts";
import { Clock } from "../src/lib/clock.ts";
import { Router } from "../src/lib/Router.ts";
import { buildTree } from "../src/ui/films/FileTree.tsx";

const film = (id: string, over: Record<string, unknown> = {}) => ({
  id, title: id, titleEn: "", subtitle: "", date: "2026-12-20", blurb: "", tags: [], specs: [], run: "", focus: 50,
  duration: 104, width: 1080, height: 1920, fps: 30, videoBytes: 1e6, video: `output/${id}.mp4`, poster: `posters/${id}.jpg`, preview: `previews/${id}.mp4`,
  codeRoot: `projects/${id}/code/`, main: "src/a.js",
  files: [{ path: "src/a.js", size: 10, lang: "javascript", viewable: true }, { path: "audio/m.mp3", size: 99, lang: null, viewable: false }], ...over,
});
const BASE = "https://example.test/films/";

test("manifest becomes a catalog with absolute URLs and derived tile shapes", () => {
  const c = FilmCatalog.fromManifest({ version: 1, films: [film("a"), film("b", { width: 1920, height: 1080 })] }, BASE);
  assert.equal(c.size, 2);
  const a = c.find("a")!;
  assert.equal(a.videoUrl, `${BASE}output/a.mp4`);
  assert.equal(a.fileUrl("src/a.js"), `${BASE}projects/a/code/src/a.js`);
  assert.equal(a.tile, "tall");
  assert.equal(c.find("b")!.tile, "wide");
  assert.equal(a.languageLabel, "JavaScript");
  assert.equal(a.number, "۰۱");
  assert.equal(a.specs[0].label, "خروجی");
});
test("catalog rejects other manifest versions and skips broken entries", () => {
  assert.throws(() => FilmCatalog.fromManifest({ version: 2, films: [] }, BASE));
  assert.equal(FilmCatalog.fromManifest({ version: 1, films: [film("a"), { id: "broken" }] }, BASE).size, 1);
});
test("neighbor wraps around both ends", () => {
  const c = FilmCatalog.fromManifest({ version: 1, films: [film("a"), film("b"), film("c")] }, BASE);
  assert.equal(c.neighbor("c", 1).id, "a");
  assert.equal(c.neighbor("a", -1).id, "c");
});

test("masonry puts each tile in the shortest column, right to left", () => {
  const items = [{ id: "a", ratio: 0.5 }, { id: "b", ratio: 1 }, { id: "c", ratio: 1 }];
  const r = MasonryLayout.compute(items, 400, true);
  assert.equal(r.columns, 2);
  const [a, b, c] = ["a", "b", "c"].map((id) => r.placements.get(id)!);
  assert.ok(a.x > b.x, "first tile starts at the right edge");
  assert.equal(b.y, 0);
  assert.equal(c.x, b.x, "third tile stacks under the shorter column");
  assert.ok(Math.abs(r.height - Math.max(a.height, b.height + 8 + c.height)) < 0.01);
  assert.equal(MasonryLayout.compute([], 400).height, 0);
});

test("highlighter escapes HTML, keeps one span per line, and colours python", () => {
  const html = highlight("def f(x):\n    return '<b>' # hi\n", "python");
  assert.equal((html.match(/class="ln"/g) ?? []).length, 2);
  assert.ok(html.includes("&lt;b&gt;"));
  assert.ok(!html.includes("<b>"));
  const toks = tokenize("def f(x): return 1", "python");
  assert.deepEqual(toks.filter((t) => t.cls).map((t) => [t.cls, t.text]), [["kw", "def"], ["fn", "f"], ["kw", "return"], ["num", "1"]]);
});
test("multi-line strings and comments stay one token across lines", () => {
  const html = highlight("/* a\nb */ x", "javascript");
  assert.equal((html.match(/t-com/g) ?? []).length, 2);
  assert.equal(lineCount("a\nb\n"), 2);
  assert.equal(lineCount("a\nb"), 2);
});
test("json separates keys from values; unknown languages stay plain", () => {
  const t = tokenize('{"a": "b", "n": 1}', "json").filter((x) => x.cls).map((x) => x.cls);
  assert.deepEqual(t, ["prop", "str", "prop", "num"]);
  assert.deepEqual(tokenize("x = 1", "nope"), [{ cls: null, text: "x = 1" }]);
});

test("clock formats mm:ss in Persian digits", () => {
  assert.equal(Clock.format(104), "۱:۴۴");
  assert.equal(Clock.format(5, false), "0:05");
});
test("router understands the films routes", () => {
  assert.deepEqual(Router.parse("#/films"), { name: "films", id: null, code: false });
  assert.deepEqual(Router.parse("#/films/hypergame"), { name: "films", id: "hypergame", code: false });
  assert.deepEqual(Router.parse("#/films/hypergame/code"), { name: "films", id: "hypergame", code: true });
  assert.equal(Router.href({ name: "films", id: "x", code: true }), "#/films/x/code");
  assert.equal(Router.href({ name: "films", id: "x" }), "#/films/x");
  assert.equal(Router.href({ name: "films", id: null }), "#/films");
  assert.deepEqual(Router.parse("#/read/nash-equilibrium/2"), { name: "read", key: "nash-equilibrium:2" });
});
test("file tree groups folders first and keeps files in them", () => {
  const tree = buildTree([
    { path: "README.md", size: 1, lang: "markdown", viewable: true },
    { path: "src/a.py", size: 1, lang: "python", viewable: true },
    { path: "src/b.py", size: 1, lang: "python", viewable: true },
  ]);
  assert.deepEqual(tree.map((n) => n.name), ["src", "README.md"]);
  assert.deepEqual(tree[0].children.map((n) => n.name), ["a.py", "b.py"]);
});
