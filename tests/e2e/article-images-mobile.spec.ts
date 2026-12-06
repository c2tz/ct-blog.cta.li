import { expect, test } from "@playwright/test";
import { waitForAppReady } from "./site-fixture";

test("keeps article photos inline on touch-first devices", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "Requires a touch-enabled browser context.");
  for (const path of ["/posts/mdx-smoke-test?photo=separee", "/posts/test-lightbox-paysage"]) {
    await page.goto(path);
    await waitForAppReady(page);

    const image = page.locator(".site-prose img").first();
    const dialog = page.locator("md-dialog[data-site-image-dialog]");
    await expect(image).toBeVisible();
    await expect(image).not.toHaveAttribute("data-image-dialog");
    await expect(image).not.toHaveAttribute("role", "button");
    await image.tap();
    await expect(dialog).not.toHaveAttribute("open");
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(path);
  }
});
