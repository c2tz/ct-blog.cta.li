import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";

// Double dollars also work inline, without interpreting prices as mathematics.
export const remarkMathPlugin = [remarkMath, { singleDollarTextMath: false }];

// MathML is rendered natively: no KaTeX JavaScript, stylesheet or fonts are sent
// to readers. Keep the TeX annotation for assistive tools, but out of Pagefind.
export function rehypeMathMl() {
  const render = rehypeKatex({ output: "mathml", trust: false, strict: "error" });
  return (tree, file) => {
    const messageCount = file.messages.length;
    render(tree, file);
    const error = file.messages
      .slice(messageCount)
      .find((message) => message.source === "rehype-katex");
    // Fail the build instead of publishing a broken formula or KaTeX's styled
    // error fallback, which is incompatible with the site's strict CSP.
    if (error) file.fail(error);

    const walk = (node) => {
      if (node.type !== "element" && node.type !== "root") return;
      if (node.tagName === "annotation") {
        node.properties["data-pagefind-ignore"] = "all";
      }
      if (
        node.properties?.className?.includes("katex") &&
        node.children?.some(
          (child) => child.tagName === "math" && child.properties?.display === "block",
        )
      ) {
        node.properties.className.push("site-math-block");
        node.properties.tabIndex = 0;
        node.properties.role = "group";
        node.properties.ariaLabel = "Formule mathématique";
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}
