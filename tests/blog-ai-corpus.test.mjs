import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";

import {
  buildBlogAiCorpus,
  extractArticleText,
  writeBlogAiCorpus,
} from "../scripts/build-blog-ai-corpus.mjs";

async function fixture(t, files) {
  const root = await mkdtemp(join(tmpdir(), "blog-ai-corpus-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [file, contents] of Object.entries(files)) {
    const destination = join(root, "src/content/blog", file);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, contents);
  }
  return root;
}

test("indexes only listed articles and writes outside the public directory", async (t) => {
  const root = await fixture(t, {
    "visible.md": "---\ntitle: Public\n---\n\nTexte visible.",
    "hidden.mdx": "---\ntitle: Secret\nlisted: false\n---\n\nPrivate {invalid MDX never parsed}",
    "draft.md": "---\ntitle: Draft\nlisted: false\n---\n\nInvisible.",
    "excluded.md": "---\ntitle: Public sans IA\nlisted: true\nai: false\n---\n\nExclu du corpus.",
  });
  const corpus = await writeBlogAiCorpus({ root });
  assert.deepEqual(corpus, {
    version: 1,
    articles: [
      {
        id: "visible",
        title: "Public",
        url: "/posts/visible",
        text: "Texte visible.",
      },
    ],
  });
  assert.deepEqual(
    JSON.parse(await readFile(join(root, ".generated/blog-ai-corpus.json"), "utf8")),
    corpus,
  );
  await assert.rejects(readFile(join(root, "public/blog-ai-corpus.json")), { code: "ENOENT" });
  await assert.rejects(readFile(join(root, "dist/blog-ai-corpus.json")), { code: "ENOENT" });
});

test("uses Astro IDs for nested index files, Unicode and custom slugs deterministically", async (t) => {
  const root = await fixture(t, {
    "Guide ÉTÉ/index.md": "---\ntitle: Guide\n---\n\nGuide.",
    "Zed.md": "---\ntitle: Zed\nslug: guides/personnalise\n---\n\nPersonnalisé.",
    "A Note!.md": "---\ntitle: Note\n---\n\nNote.",
  });
  const first = await buildBlogAiCorpus({ root });
  assert.deepEqual(
    first.articles.map(({ id, url }) => ({ id, url })),
    [
      { id: "a-note", url: "/posts/a-note" },
      { id: "guide-été", url: "/posts/guide-%C3%A9t%C3%A9" },
      { id: "guides/personnalise", url: "/posts/guides/personnalise" },
    ],
  );
  for (const article of first.articles) {
    const canonical = new URL(article.url, "https://ct-blog.cta.li");
    assert.equal(canonical.pathname, article.url);
    assert.equal(decodeURIComponent(canonical.pathname.slice("/posts/".length)), article.id);
  }
  assert.equal(JSON.stringify(await buildBlogAiCorpus({ root })), JSON.stringify(first));
});

test("rejects custom slugs that escape the article path after URL normalization", async (t) => {
  const root = await fixture(t, {
    "escape.md": "---\ntitle: Escape\nslug: '%2e%2e/not-an-article'\n---\n\nText.",
  });
  await assert.rejects(buildBlogAiCorpus({ root }), /Unsupported article URL slug/);
});

test("extracts rendered shortcode prose, tables and visible authored code without HTML metadata", async () => {
  const text = await extractArticleText(
    `## Une note

{{< admonition type="info" title="À retenir" >}}

Utilisez **Node** et \`pnpm build\`.

{{< /admonition >}}

| Outil | Version |
| --- | --- |
| Node | 24 |

\`\`\`js
console.log("exemple visible");
\`\`\`

<script>secretScript()</script>
<style>.secretStyle { color: red }</style>
<p hidden>secretHidden</p>
<p data-secret="secretAttribute">Du texte &amp; du HTML.</p>
`,
    "/article.md",
  );
  for (const expected of [
    "Une note",
    "À retenir",
    "Utilisez Node",
    "pnpm build",
    "Node",
    "24",
    "exemple visible",
    "Du texte & du HTML.",
  ]) {
    assert.ok(text.includes(expected), expected);
  }
  assert.doesNotMatch(text, /secretScript|secretStyle|secretHidden|secretAttribute|<|\{\{</);
});

test("parses MDX without executing or exposing imports, expressions and component properties", async () => {
  const text = await extractArticleText(
    `import Private from "./missing-private-module.js";

export const privateValue = (() => { throw new Error("MUST_NOT_RUN"); })();

## Texte statique

Public **lisible** {privateValue}.

<Private secret="private-prop">private-children</Private>

<div>Texte HTML statique.</div>

<div hidden>private-hidden</div>

<div style={{display: "none"}}>private-dynamic-hidden</div>

<div {...privateValue}>private-spread-attributes</div>
`,
    "/article.mdx",
  );
  assert.match(text, /Texte statique/);
  assert.match(text, /Public lisible/);
  assert.match(text, /Texte HTML statique/);
  assert.doesNotMatch(text, /private|Private|MUST_NOT_RUN|missing-private|import|export/);
});

test("extracts LaTeX once in Markdown and MDX while preserving prices and code", async () => {
  const body = String.raw`L’énergie $$E=mc^2$$ et le prix $5 ou $10.

$$
\frac{\partial f}{\partial t} = 0
$$`;
  const markdown = `${body}\n\n\`\`\`text\n$$x+y$$\n\`\`\`\n`;
  for (const extension of ["md", "mdx"]) {
    const text = await extractArticleText(markdown, `/math.${extension}`);
    assert.equal(text.match(/E=mc\^2/g)?.length, 1);
    assert.equal(text.match(/\\frac\{\\partial f\}\{\\partial t\}/g)?.length, 1);
    assert.match(text, /prix \$5 ou \$10/);
    assert.match(text, /\$\$x\+y\$\$/);
    assert.doesNotMatch(text, /MathML|<math|annotation|katex|∂/);
  }
});

test("rejects an ambiguous visibility flag instead of indexing it", async (t) => {
  const root = await fixture(t, {
    "ambiguous.md": '---\ntitle: Private\nlisted: "false"\n---\n\nPrivate.',
  });
  await assert.rejects(buildBlogAiCorpus({ root }), /Invalid listed flag/);
});

test("rejects an ambiguous AI exclusion flag instead of indexing it", async (t) => {
  const root = await fixture(t, {
    "ambiguous.md": '---\ntitle: Public\nai: "false"\n---\n\nExclu.',
  });
  await assert.rejects(buildBlogAiCorpus({ root }), /Invalid ai flag/);
});

test("rejects duplicate IDs so a hidden article cannot shadow a public article", async (t) => {
  const root = await fixture(t, {
    "one.md": "---\ntitle: One\nslug: same\n---\n\nOne.",
    "two.md": "---\ntitle: Two\nslug: same\nlisted: false\n---\n\nTwo.",
  });
  await assert.rejects(buildBlogAiCorpus({ root }), /same|Duplicate/);
});
