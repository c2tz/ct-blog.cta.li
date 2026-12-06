import assert from "node:assert/strict";
import test from "node:test";
import { countArticleWords, getArticleReadingStats } from "../src/lib/article-reading.mjs";
import { createPostContent, parsePostArguments } from "../scripts/new-post.mjs";

test("counts French words in rendered prose without splitting inline markup", () => {
  assert.equal(
    countArticleWords("<p>L’article d’aujourd’hui est <strong>très</strong> clair.</p>"),
    5,
  );
  assert.equal(countArticleWords("<p>Bon<strong>jour</strong> à tous&nbsp;!</p><p>Merci.</p>"), 4);
  assert.equal(countArticleWords("<p>Bonjour</p><p>encore</p>"), 2);
  assert.equal(countArticleWords("<p>🚀 — … !</p>"), 0);
});

test("excludes code blocks, formulas, duplicated navigation and hidden interface text", () => {
  const html = `<h2>Un titre</h2><p>Deux mots</p><pre><code>const hidden = true</code></pre>
    <math><mtext>longue formule</mtext><annotation>longue formule</annotation></math>
    <nav>Un titre</nav><div hidden>Texte caché</div><span aria-hidden="true">icône</span>
    <div style="display: none">Texte caché</div><span class="sr-only">aide</span>
    <aside data-pagefind-ignore>Sommaire répété</aside><svg><text>Graphique</text></svg>
    <script>const secret = 1</script><img alt="Texte alternatif" src="image.webp">
    <p>Un <code>mot</code></p>`;
  assert.equal(countArticleWords(html), 6);
});

test("excludes Material Web shortcode buttons from the word count", () => {
  for (const tag of [
    "md-elevated-button",
    "md-filled-button",
    "md-filled-tonal-button",
    "md-outlined-button",
    "md-text-button",
  ]) {
    const html = `<p>Deux mots</p><${tag} href="/"><span class="material-button-label">Lire la suite</span></${tag}>`;
    assert.equal(countArticleWords(html), 2);
  }
});

test("rounds the French estimate up and lets authors override speed or duration", () => {
  assert.equal(getArticleReadingStats("<p>Bonjour</p>").minutes, 1);
  assert.equal(getArticleReadingStats("", { wordCount: 214 }).minutes, 1);
  assert.equal(getArticleReadingStats("", { wordCount: 215 }).minutes, 2);
  assert.equal(getArticleReadingStats("", { wordCount: 1200, wordsPerMinute: 200 }).minutes, 6);
  assert.equal(getArticleReadingStats("", { wordCount: 1200, minutes: 9 }).minutes, 9);
  assert.equal(getArticleReadingStats("", false), null);
  assert.equal(getArticleReadingStats("", { showTime: false }).showTime, false);
  assert.equal(getArticleReadingStats("", { showWordCount: false }).showWordCount, false);
});

test("offers editable defaults and validated options when creating an article", () => {
  assert.match(
    createPostContent("Article"),
    /reading:\n {2}showWordCount: true\n {2}showTime: true\n {2}wordsPerMinute: 214/,
  );
  const options = parsePostArguments([
    "Article",
    "--reading-speed",
    "180",
    "--reading-minutes",
    "8",
    "--word-count",
    "1200",
    "--no-word-count",
  ]);
  const content = createPostContent(options.title, options);
  assert.match(content, /showWordCount: false/);
  assert.match(content, /wordsPerMinute: 180/);
  assert.match(content, /minutes: 8/);
  assert.match(content, /wordCount: 1200/);
  assert.match(createPostContent("Article", { reading: false }), /reading: false/);
  for (const value of ["0", "-1", "12.5", "NaN", "1001"]) {
    assert.throws(() => parsePostArguments(["Article", "--reading-speed", value]));
  }
  assert.throws(() => parsePostArguments(["Article", "--reading-minutes"]));
  assert.throws(() =>
    parsePostArguments(["Article", "--no-reading-info", "--reading-speed", "180"]),
  );
});
