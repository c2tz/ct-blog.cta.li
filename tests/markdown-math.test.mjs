import assert from "node:assert/strict";
import test from "node:test";
import { parseFragment } from "parse5";

import config from "../astro.config.mjs";

const renderer = await config.markdown.processor.createRenderer(config.markdown);

function allNodes(node) {
  return [node, ...(node.childNodes ?? []).flatMap(allNodes)];
}

function attribute(node, name) {
  return node.attrs?.find((item) => item.name === name)?.value;
}

test("renders inline and display LaTeX as native MathML without client assets or inline styles", async () => {
  const { code } = await renderer.render(String.raw`Une énergie $$E = mc^2$$.

$$
\frac{\partial f}{\partial t} + \mathbf{v}\cdot\nabla f = 0
$$
`);
  const nodes = allNodes(parseFragment(code));
  const equations = nodes.filter((node) => node.tagName === "math");
  assert.equal(equations.length, 2);
  for (const equation of equations) {
    assert.equal(equation.namespaceURI, "http://www.w3.org/1998/Math/MathML");
  }
  assert.equal(attribute(equations[0], "display"), undefined);
  assert.equal(attribute(equations[1], "display"), "block");
  assert.ok(nodes.some((node) => node.tagName === "mfrac"));
  const block = nodes.find((node) =>
    attribute(node, "class")?.split(" ").includes("site-math-block"),
  );
  assert.equal(attribute(block, "tabindex"), "0");
  for (const annotation of nodes.filter((node) => node.tagName === "annotation")) {
    assert.equal(attribute(annotation, "encoding"), "application/x-tex");
    assert.equal(attribute(annotation, "data-pagefind-ignore"), "all");
  }
  assert.ok(nodes.every((node) => attribute(node, "style") === undefined));
  assert.ok(nodes.every((node) => !["script", "link", "style", "pre"].includes(node.tagName)));
  assert.doesNotMatch(code, /katex-html|katex-mathml|katex-display/);
});

test("keeps dollar prices, single-dollar text and authored code literal", async () => {
  const { code } = await renderer.render(`Prix $5 et $10. Variable $x$.

Exemple \`$$E=mc^2$$\`.

\`\`\`text
$$\\frac{a}{b}$$
\`\`\`
`);
  assert.match(code, /Prix \$5 et \$10\. Variable \$x\$/);
  assert.match(code, /<code>\$\$E=mc\^2\$\$<\/code>/);
  assert.match(code, /<pre/);
  assert.match(code, /\\frac\{a\}\{b\}/);
  assert.doesNotMatch(code, /<math|class="katex/);
});

test("compiles the same LaTeX syntax in MDX without interpreting braces as expressions", async () => {
  const mdx = await config.markdown.processor.createMdxRenderer(config.markdown, {
    optimize: false,
  });
  const { code } = await mdx.process(
    String.raw`<aside>Une formule statique.</aside>

Rapport $$\frac{a}{b}$$.

$$
\begin{aligned}
x &= a+b \\
y &= c+d
\end{aligned}
$$
`,
    "/math-test.mdx",
    {},
  );
  assert.match(code, /_components\.math/);
  assert.match(code, /_components\.mfrac/);
  assert.match(code, /_components\.mtable/);
  assert.match(code, /site-math-block/);
  assert.doesNotMatch(code, /from ["'][^"']*(?:katex|mathjax)|client:|katex-html/);
});

test("rejects malformed or unsupported formulas instead of silently publishing an error", async () => {
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    for (const formula of [String.raw`\frac{a`, String.raw`\notARealCommand{x}`]) {
      await assert.rejects(renderer.render(`Dans $$${formula}$$.`), /Could not render math/);
    }
  } finally {
    console.error = originalConsoleError;
  }
});
