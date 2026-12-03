import { parseFrontmatter, unified } from "@astrojs/markdown-remark";
import { glob } from "astro/loaders";
import { randomUUID } from "node:crypto";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseFragment } from "parse5";

import { remarkMathPlugin } from "../src/lib/markdown-math.mjs";
import remarkHugoMaterialShortcodes from "../src/lib/remark-hugo-material-shortcodes.mjs";

const MAX_ARTICLE_CHARACTERS = 200_000;
const MAX_CORPUS_BYTES = 5_000_000;
const EXCLUDED_ELEMENTS = new Set(["script", "style", "template", "iframe", "noscript"]);
const BLOCK_ELEMENTS = new Set([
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
  "pre",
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

function staticText(node) {
  const type =
    node.type ?? (node.nodeName === "#text" ? "text" : node.tagName ? "element" : "root");
  if (type === "text") return node.value;
  if (type !== "root" && type !== "element" && !type.startsWith("mdxJsx")) {
    return "";
  }

  const name = node.tagName ?? node.name;
  // A component may hide or replace its children. Only literal HTML is indexable
  // without running the article's JavaScript or importing its components.
  if (name && (EXCLUDED_ELEMENTS.has(name) || !/^[a-z][a-z0-9-]*$/.test(name))) return "";
  if (
    node.attributes?.some(
      (attribute) =>
        attribute.type === "mdxJsxExpressionAttribute" ||
        (attribute.value !== null && typeof attribute.value === "object"),
    )
  ) {
    return "";
  }
  const attributes =
    node.properties ??
    Object.fromEntries(
      (node.attributes ?? node.attrs ?? []).map((attribute) => [
        attribute.name,
        attribute.value ?? true,
      ]),
    );
  if (
    (attributes.hidden !== undefined && attributes.hidden !== false) ||
    attributes.ariaHidden === true ||
    attributes.ariaHidden === "true" ||
    attributes["aria-hidden"] === "true" ||
    (typeof attributes.style === "string" &&
      /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(attributes.style))
  ) {
    return "";
  }

  if (name === "img") return typeof attributes.alt === "string" ? attributes.alt : "";
  const text = (node.children ?? node.childNodes ?? []).map(staticText).join("");
  return BLOCK_ELEMENTS.has(name) ? `\n${text}\n` : text;
}

export async function extractArticleText(body, filePath) {
  let text = "";
  const processor = unified({
    // Keep the parsed TeX as text, before MathML rendering. Its presentation and
    // source annotation would otherwise duplicate every formula in the corpus.
    remarkPlugins: [remarkMathPlugin, remarkHugoMaterialShortcodes],
    rehypePlugins: [
      () => (tree) => {
        text = staticText(tree);
      },
    ],
  });
  if (filePath.endsWith(".mdx")) {
    const renderer = await processor.createMdxRenderer(
      { syntaxHighlight: false },
      { optimize: false },
    );
    // Compilation parses MDX but never evaluates its exports, expressions or imports.
    await renderer.process(body, filePath, {});
  } else {
    const renderer = await processor.createRenderer({ syntaxHighlight: false });
    const { code } = await renderer.render(body, { fileURL: pathToFileURL(filePath) });
    // Markdown's raw HTML is resolved after user rehype plugins. Parse the final
    // HTML so hidden/script content is excluded and entity text stays accurate.
    text = staticText(parseFragment(code));
  }
  return text
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function buildBlogAiCorpus({
  root = process.cwd(),
  contentDirectory = "src/content/blog",
} = {}) {
  const rootUrl = pathToFileURL(`${resolve(root)}/`);
  const entries = new Map();
  const entryType = {
    getEntryInfo({ contents }) {
      const { frontmatter, content } = parseFrontmatter(contents);
      return { data: frontmatter, body: content };
    },
  };
  // Use Astro's own glob loader so nested index files, Unicode slugs and the
  // frontmatter slug override have precisely the same IDs as the blog routes.
  await glob({ base: contentDirectory, pattern: "**/*.{md,mdx}" }).load({
    config: { root: rootUrl, srcDir: new URL("src/", rootUrl), prerenderConflictBehavior: "error" },
    collection: "blog",
    logger: {
      warn: console.warn,
      error: (message) => {
        throw new Error(message);
      },
    },
    parseData: ({ data }) => data,
    generateDigest: () => "",
    entryTypes: new Map([
      [".md", entryType],
      [".mdx", entryType],
    ]),
    store: {
      keys: () => entries.keys(),
      // This is a fresh snapshot, not an incremental cache. Always parse each
      // file, including identical sources that might otherwise conceal a slug collision.
      get: () => undefined,
      delete: (id) => entries.delete(id),
      set(entry) {
        if (entries.has(entry.id)) throw new Error(`Duplicate blog article ID: ${entry.id}`);
        entries.set(entry.id, entry);
      },
    },
  });

  const articles = [];
  for (const entry of [...entries.values()].sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  )) {
    const { id, data, body, filePath } = entry;
    if (data.listed !== undefined && typeof data.listed !== "boolean") {
      throw new Error(`Invalid listed flag in ${filePath}; expected a boolean`);
    }
    if (data.ai !== undefined && typeof data.ai !== "boolean") {
      throw new Error(`Invalid ai flag in ${filePath}; expected a boolean`);
    }
    if (data.listed === false || data.ai === false) continue;
    if (typeof data.title !== "string" || !data.title.trim()) {
      throw new Error(`Missing article title in ${filePath}`);
    }
    if (
      !id ||
      /[?#\\]/.test(id) ||
      id.split("/").some((part) => !part || part === "." || part === "..")
    ) {
      throw new Error(`Unsupported article URL slug in ${filePath}: ${id}`);
    }
    const url = new URL(`/posts/${id}`, "https://ct-blog.cta.li").pathname;
    if (!url.startsWith("/posts/")) {
      throw new Error(`Unsupported article URL slug in ${filePath}: ${id}`);
    }
    const text = await extractArticleText(body, resolve(root, filePath));
    if (text.length > MAX_ARTICLE_CHARACTERS) {
      throw new Error(`Article exceeds AI corpus size limit: ${filePath}`);
    }
    if (text) articles.push({ id, title: data.title.trim(), url, text });
  }
  const corpus = { version: 1, articles };
  if (Buffer.byteLength(JSON.stringify(corpus)) > MAX_CORPUS_BYTES) {
    throw new Error("Blog AI corpus exceeds its 5 MB size limit");
  }
  return corpus;
}

export async function writeBlogAiCorpus({ root = process.cwd() } = {}) {
  const corpus = await buildBlogAiCorpus({ root });
  const destination = resolve(root, ".generated/blog-ai-corpus.json");
  await mkdir(dirname(destination), { recursive: true });
  const temporary = `${destination}.${randomUUID()}.tmp`;
  await writeFile(temporary, `${JSON.stringify(corpus)}\n`, "utf8");
  await rename(temporary, destination);
  return corpus;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const corpus = await writeBlogAiCorpus();
  console.info(`AI corpus: ${corpus.articles.length} listed article(s)`);
}
