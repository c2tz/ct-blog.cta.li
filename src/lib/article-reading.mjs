import { parseFragment } from "parse5";

// Brysbaert (2019), Table 5: French silent reading, 6 studies / 215 adults.
// See guide/temps-de-lecture.md for the evidence and its limits.
export const DEFAULT_READING_WORDS_PER_MINUTE = 214;

const excluded = new Set([
  "script",
  "style",
  "template",
  "noscript",
  "svg",
  "math",
  "pre",
  "nav",
  "button",
  "md-elevated-button",
  "md-filled-button",
  "md-filled-tonal-button",
  "md-outlined-button",
  "md-text-button",
]);
const blocks = new Set([
  "address",
  "article",
  "aside",
  "blockquote",
  "br",
  "dd",
  "details",
  "div",
  "dl",
  "dt",
  "figcaption",
  "figure",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "li",
  "main",
  "ol",
  "p",
  "section",
  "summary",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "ul",
]);
const segmenter = new Intl.Segmenter("fr", { granularity: "word" });

function readableText(node) {
  if (node.nodeName === "#text") return node.value;
  if (excluded.has(node.tagName)) return " ";
  const attributes = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
  if (
    Object.hasOwn(attributes, "hidden") ||
    attributes["aria-hidden"] === "true" ||
    Object.hasOwn(attributes, "data-pagefind-ignore") ||
    /(?:^|\s)sr-only(?:\s|$)/.test(attributes.class ?? "") ||
    /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(attributes.style ?? "")
  ) {
    return " ";
  }
  const text = (node.childNodes ?? []).map(readableText).join("");
  return blocks.has(node.tagName) ? ` ${text} ` : text;
}

export function countArticleWords(html) {
  const text = readableText(parseFragment(html));
  let words = 0;
  for (const segment of segmenter.segment(text)) {
    if (segment.isWordLike) words += 1;
  }
  return words;
}

export function getArticleReadingStats(html, options = {}) {
  if (options === false) return null;
  const words = options.wordCount ?? countArticleWords(html);
  const wordsPerMinute = options.wordsPerMinute ?? DEFAULT_READING_WORDS_PER_MINUTE;
  const minutes = options.minutes ?? Math.max(1, Math.ceil(words / wordsPerMinute));
  return {
    words,
    minutes,
    wordsPerMinute,
    showWordCount: options.showWordCount !== false,
    showTime: options.showTime !== false,
  };
}
