import { expect, test, expectNoPageOverflow, gotoRoute } from "./site-fixture";

test("shows word count and estimated reading time below the article title", async ({ page }) => {
  await gotoRoute(page, "/posts/bienvenue-sur-ct-blog");
  const header = page.locator(".post-header");
  const stats = header.locator("[data-post-reading-stats]");
  await expect(stats).toBeVisible();
  await expect(stats.locator("[data-post-word-count]")).toHaveText(/[\d\s]+ mots?/);
  await expect(stats.locator("[data-post-reading-time]")).toHaveText(
    /Environ [1-9]\d* min de lecture/,
  );
  await expect(stats).toHaveAttribute("data-pagefind-ignore");
  const titleBox = await header.locator("h1").boundingBox();
  const statsBox = await stats.boundingBox();
  expect(statsBox!.y).toBeGreaterThanOrEqual(titleBox!.y + titleBox!.height);
  await expectNoPageOverflow(page);
  await page.locator(".home-detail-trigger").click();
  await expect(stats).toBeVisible();
  await expectNoPageOverflow(page);
});
