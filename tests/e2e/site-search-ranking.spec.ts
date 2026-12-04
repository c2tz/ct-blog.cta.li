import { expect, test, gotoRoute } from "./site-fixture";
import { routeSearchCorpus } from "../fixtures/search-index";
import { useClassicSearch } from "./site-search-helpers";

for (const withQuery of [true, false]) {
  test(`keeps twelve relevant results from the full French index (${withQuery ? "query" : "browse"})`, async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem("home-detail-view-v1", "true"));
    await routeSearchCorpus(page);
    let fragments = 0;
    page.on("request", (request) => {
      if (request.url().includes("/pagefind/fragment/")) fragments += 1;
    });
    await gotoRoute(page, "/");
    const button = page.locator("[data-search-open]");
    await expect(page.locator("[data-site-search-trigger]")).toHaveAttribute(
      "data-search-loader-armed",
      "true",
    );
    await button.dispatchEvent("click");
    const dialog = page.locator("md-dialog.site-search-dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(button).toBeEnabled();
    await useClassicSearch(dialog);
    const results = dialog.locator("[data-search-results] a");
    if (withQuery) {
      await dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" }).fill("corpus");
      await expect(results).toHaveCount(12);
      await expect(dialog.locator('a[href="/posts/corpus-a"]')).toHaveCount(0);
      expect(fragments).toBe(100);
    }
    if (!withQuery) {
      await dialog.locator("[data-search-tags] md-filter-chip").first().click();
      await expect(results).toHaveCount(12);
    }
    await expect(results).toHaveCount(12);
    expect(fragments).toBeLessThanOrEqual(100);
  });
}
