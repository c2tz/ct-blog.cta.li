import { expect, test } from "@playwright/test";
import { waitForAppReady } from "./site-fixture";

test("keeps article photos inline on touch-first devices", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "Requires a touch-enabled browser context.");
  await page.goto("/posts/mdx-smoke-test?photo=separee");
  await waitForAppReady(page);

  const image = page.locator(".site-prose img").first();
  const dialog = page.locator("md-dialog[data-site-image-dialog]");
  await expect(image).toBeVisible();
  await expect(image).not.toHaveAttribute("data-image-dialog");
  await expect(image).not.toHaveAttribute("role", "button");
  await image.tap();
  await expect(dialog).not.toHaveAttribute("open");
  await expect(page).toHaveURL(/\/posts\/mdx-smoke-test\?photo=separee$/);
});
