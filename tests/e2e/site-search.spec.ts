import { expect, test, gotoRoute, waitForNativeEnhancement } from "./site-fixture";
import type { Page } from "@playwright/test";
import { useClassicSearch } from "./site-search-helpers";
import sharp from "sharp";

const searchTriggerSelector = "[data-site-search-trigger]";

async function warmSearch(page: Page) {
  const trigger = page.locator(searchTriggerSelector);
  const openButton = page.locator("[data-search-open]");
  await expect(trigger).toHaveAttribute("data-search-loader-armed", "true");

  await expect(trigger).not.toHaveAttribute("data-search-enhanced", "true");
  await openButton.focus();
  await expect(trigger).toHaveAttribute("data-search-enhanced", "true");

  return { openButton, trigger };
}

async function openSearch(page: Page) {
  const trigger = page.locator(searchTriggerSelector);
  const openButton = page.locator("[data-search-open]");
  const dialog = page.locator("[data-search-dialog]");
  await expect(trigger).toHaveAttribute("data-search-loader-armed", "true");

  await expect(trigger).not.toHaveAttribute("data-search-enhanced", "true");
  // Dispatch without pointer movement so pointerenter cannot prewarm the chunk.
  await openButton.dispatchEvent("click");
  await expect(trigger).toHaveAttribute("data-search-enhanced", "true");
  await expect(dialog).toBeVisible();
  // `md-dialog` is visible before its opening animation and `show()` promise
  // have settled. Wait for the trigger state restored by the runtime so a
  // very fast WebKit test cannot click a still-inert select inside the dialog.
  await expect(openButton).toBeEnabled();
  await expect(openButton).not.toHaveAttribute("aria-busy", "true");
  await useClassicSearch(dialog);

  return { dialog, openButton, trigger };
}

async function enableDetailedView(page: Page) {
  await waitForNativeEnhancement(page, "[data-home-detail-toggle]");
  await page.locator("md-icon-button.home-detail-trigger").click();
  await expect(page.locator("html")).toHaveAttribute("data-home-detail-view", "true");
}

test("dims scroll-to-top beneath the search scrim and restores it after closing", async ({
  page,
}) => {
  await gotoRoute(page, "/posts/hugo-material-shortcodes");
  await page.evaluate(() => window.scrollTo(0, 800));
  const scrollTop = page.locator("[data-scroll-top]");
  await expect(scrollTop).toBeVisible();
  await scrollTop.evaluate((element) => {
    // A solid patch verifies the actual painting order, as in the lightbox test.
    (element as HTMLElement).style.background = "rgb(255, 0, 255)";
    Array.from(element.children).forEach(
      (child) => ((child as HTMLElement).style.visibility = "hidden"),
    );
  });
  const { dialog } = await openSearch(page);
  await expect
    .poll(() =>
      page
        .locator("[data-search-dialog] .scrim")
        .evaluate((element) => Number(getComputedStyle(element).opacity)),
    )
    .toBeCloseTo(0.32, 2);
  const box = (await scrollTop.boundingBox())!;
  const sample = async () =>
    sharp(await page.screenshot({ scale: "css" }))
      .extract({ left: Math.round(box.x + 2), top: Math.round(box.y + 2), width: 1, height: 1 })
      .removeAlpha()
      .raw()
      .toBuffer();
  const dimmed = await sample();
  expect(dimmed[0]).toBeGreaterThan(150);
  expect(dimmed[0]).toBeLessThan(200);
  expect(dimmed[1]).toBeLessThan(5);
  expect(dimmed[2]).toBeGreaterThan(150);
  expect(dimmed[2]).toBeLessThan(200);

  await page.getByRole("button", { name: "Fermer la recherche" }).click();
  await expect(dialog).toBeHidden();
  expect([...(await sample())]).toEqual([255, 0, 255]);
  await scrollTop.evaluate((element) => {
    (element as HTMLElement).style.removeProperty("background");
    Array.from(element.children).forEach((child) =>
      (child as HTMLElement).style.removeProperty("visibility"),
    );
  });
  await page.getByRole("button", { name: "Retour en haut", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("keeps search and tags when switching between simple and detailed mode", async ({ page }) => {
  await gotoRoute(page, "/");
  await waitForNativeEnhancement(page, "[data-home-detail-toggle]");
  const { openButton, dialog } = await openSearch(page);
  const query = dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" });
  await query.fill("Bienvenue");
  const tag = dialog.locator("md-filter-chip").first();
  await tag.click();
  await expect(tag).toHaveJSProperty("selected", true);
  for (const detailed of [true, false]) {
    await page.getByRole("button", { name: "Fermer la recherche" }).click();
    await page.locator(".home-detail-trigger").click();
    if (detailed) {
      await expect(page.locator("html")).toHaveAttribute("data-home-detail-view", "true");
    } else {
      await expect(page.locator("html")).not.toHaveAttribute("data-home-detail-view", "true");
    }
    await openButton.click();
    await expect(openButton).toBeEnabled();
    await expect(query).toHaveValue("Bienvenue");
    await expect(tag).toBeVisible();
    await expect(tag).toHaveJSProperty("selected", true);
    await expect(dialog.getByRole("combobox")).toHaveCount(0);
  }
});

test("does not force a scrollbar while the search dialog opens", async ({ page }) => {
  await gotoRoute(page, "/");
  const { openButton } = await warmSearch(page);
  const host = page.locator("[data-search-dialog]");
  await host.evaluate((element) => {
    element.addEventListener(
      "open",
      () => {
        const scroller = element.shadowRoot?.querySelector(".scroller");
        element.setAttribute(
          "data-test-opening-overflow",
          scroller ? getComputedStyle(scroller).overflowY : "missing",
        );
      },
      { once: true },
    );
  });

  await openButton.click();
  await expect(host).toHaveAttribute("data-test-opening-overflow", "auto");
  await expect(page.getByRole("dialog", { name: "Recherche" })).toBeVisible();

  const scrolled = await host.evaluate(async (element) => {
    const scroller = element.shadowRoot?.querySelector<HTMLElement>(".scroller");
    const content = element.querySelector<HTMLElement>(".site-search-dialog-content");
    if (!scroller || !content) return 0;
    const filler = document.createElement("div");
    filler.style.height = "1600px";
    content.append(filler);
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
    scroller.scrollTop = 100;
    return scroller.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(0);
});

test("shows the official four-color progress while the search dialog opens slowly", async ({
  page,
}) => {
  await gotoRoute(page, "/");
  const { openButton } = await warmSearch(page);
  const openProgress = page.locator("md-circular-progress[data-search-open-progress]");
  const dialog = page.getByRole("dialog", { name: "Recherche" });
  await expect(openProgress).toHaveAttribute("indeterminate", "");
  await expect(openProgress).toHaveAttribute("four-color", /^(?:|true)$/);
  await page.locator("[data-search-dialog]").evaluate((element) => {
    const released = new Promise<void>((resolve) => {
      element.addEventListener("test-search-dialog-ready", () => resolve(), { once: true });
    });
    void customElements.whenDefined("md-dialog").then(() => {
      const materialDialog = element as HTMLElement & { show(): Promise<void> };
      const show = materialDialog.show.bind(materialDialog);
      materialDialog.show = async () => {
        await released;
        await show();
      };
    });
  });

  await openButton.click();
  await expect(openProgress).toBeVisible();
  await page.locator("[data-search-dialog]").dispatchEvent("test-search-dialog-ready");
  await expect(dialog).toBeVisible();
  await expect(openProgress).toBeHidden();
});

test("opens and refocuses search with Cmd/Ctrl+K without stealing editable field shortcuts", async ({
  page,
}) => {
  await gotoRoute(page, "/");

  const trigger = page.locator(searchTriggerSelector);
  const dialog = page.getByRole("dialog", { name: "Recherche" });
  await expect(trigger).toHaveAttribute("data-search-loader-armed", "true");
  await page.keyboard.press("ControlOrMeta+K");
  await expect(trigger).toHaveAttribute("data-search-enhanced", "true");
  await expect(dialog).toBeVisible();

  const searchFieldIsFocused = () =>
    page.evaluate(() => {
      const field = document.querySelector("[data-search-input]");
      if (!(field instanceof HTMLElement)) return false;
      const control = field.shadowRoot?.querySelector("input, textarea");
      return control !== null && field.shadowRoot?.activeElement === control;
    });
  await expect.poll(searchFieldIsFocused).toBe(true);

  await page.getByRole("button", { name: "Fermer la recherche" }).focus();
  await page.keyboard.press("ControlOrMeta+K");
  await expect.poll(searchFieldIsFocused).toBe(true);

  const editableShortcutWasPrevented = await page.evaluate(async () => {
    await customElements.whenDefined("md-filled-text-field");
    const field = document.querySelector("[data-search-input]");
    if (!(field instanceof HTMLElement)) return null;
    const control = field.shadowRoot?.querySelector("input, textarea");
    if (!(control instanceof HTMLElement)) return null;

    const event = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      composed: true,
      ctrlKey: true,
      key: "k",
    });
    control.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(editableShortcutWasPrevented).toBe(false);
});

test("uses Escape to clear a search, then close its empty dialog", async ({ page }) => {
  await gotoRoute(page, "/");
  const { dialog, openButton } = await openSearch(page);
  const searchDialog = page.locator("md-dialog.site-search-dialog[open]");
  const searchInput = searchDialog.getByRole("searchbox", {
    name: "Mot-clé, titre ou contenu",
  });

  await searchInput.fill("site");
  await expect(searchInput).toHaveValue("site");
  await page.keyboard.press("Escape");
  await expect(searchInput).toHaveValue("");
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(openButton).toBeFocused();
});

test("keeps keyboard focus inside search when delayed results replace focused controls", async ({
  page,
}) => {
  await gotoRoute(page, "/");
  await openSearch(page);
  const dialog = page.locator("md-dialog[data-search-dialog]");
  const firstChip = dialog.locator("[data-search-tags] md-filter-chip").first();
  const input = dialog.getByRole("searchbox");
  await expect(firstChip).toBeVisible();
  // Relevance can reorder tags when the query changes. Follow the chosen tag,
  // not whichever chip becomes first after results arrive.
  const tag = await firstChip.getAttribute("data-search-tag");
  const chip = dialog.locator(`[data-search-tags] md-filter-chip[data-search-tag="${tag}"]`);

  // Move focus during the debounce window, before the pending search replaces
  // its filters. Both actions share one task so slow CI cannot miss the race.
  await dialog.evaluate((element) => {
    const control = element
      .querySelector("[data-search-input]")!
      .shadowRoot!.querySelector("input")!;
    control.value = "bienvenue";
    control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    element.querySelector<HTMLElement>("[data-search-tags] md-filter-chip")!.focus();
  });
  const results = dialog.locator("[data-search-results] a");
  await expect(results).toHaveCount(1);
  await expect(chip).toBeFocused();

  await results.first().evaluate((link) => {
    const panel = link.closest("[data-site-search-panel]")!;
    const control = panel.querySelector("[data-search-input]")!.shadowRoot!.querySelector("input")!;
    control.value = "";
    control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    (link as HTMLElement).focus();
  });
  await expect(results).toHaveCount(0);
  await expect(input).toBeFocused();
});

test("uses the search status as the only live result announcement", async ({ page }) => {
  await gotoRoute(page, "/");
  await openSearch(page);

  const dialog = page.locator("md-dialog.site-search-dialog[open]");
  await expect(dialog.locator("[data-search-status]")).toHaveAttribute("role", "status");
  await expect(dialog.locator("[data-search-status]")).toHaveAttribute("aria-live", "polite");
  await expect(dialog.locator("[data-search-results]")).not.toHaveAttribute("aria-live");
});

test("searches through the Material Web text field", async ({ page }) => {
  await gotoRoute(page, "/");

  await openSearch(page);
  const searchDialog = page.locator("md-dialog.site-search-dialog[open]");
  await expect
    .poll(() => searchDialog.evaluate((element) => Boolean(element.shadowRoot)))
    .toBe(true);
  await expect(searchDialog.locator(".scrim")).toHaveCSS("z-index", "1");
  await expect(page.locator(".site-search-trigger")).toHaveCSS("z-index", "10001");
  const searchInput = searchDialog.getByRole("searchbox", {
    name: "Mot-clé, titre ou contenu",
  });
  await searchInput.fill("MDX actif");

  await expect(searchDialog.locator("[data-search-status]")).toHaveText(
    /résultat|Aucun article trouvé/,
  );
  await expect(
    searchDialog.getByRole("link", { name: "Vérification MDX", exact: true }),
  ).toHaveCount(0);

  await searchInput.fill("Shortcodes Astro");
  await expect(searchDialog.locator("[data-search-status]")).toHaveText(
    /résultat|Aucun article trouvé/,
  );
  await expect(
    searchDialog.getByRole("link", { name: "Shortcodes Astro et Material Web", exact: true }),
  ).toHaveCount(0);

  await searchInput.fill("Bienvenue");
  await expect(
    searchDialog.getByRole("link", { name: "Bienvenue sur ct-blog", exact: true }),
  ).toBeVisible();
  const dates = searchDialog.locator(".site-search-panel-result-meta");
  await expect(dates.locator("time")).toHaveCount(1);
  await expect(dates.locator('[aria-label="Création du post"]')).toBeVisible();
  await expect(dates.locator('[aria-label="Dernière modification du post"]')).toHaveCount(0);
  await expect(dates.locator(".site-search-panel-result-meta-separator")).toHaveCount(0);

  await searchInput.fill("site");
  const excerpt = searchDialog.locator(".site-search-panel-result-excerpt");
  await expect(excerpt).toHaveText(/^Ce site est un carnet de notes/);
  await expect(excerpt).not.toHaveText(/^\s*\./);
});

test("never exposes the internal Pagefind placeholder", async ({ page }) => {
  await gotoRoute(page, "/");
  await enableDetailedView(page);
  await openSearch(page);
  const dialog = page.locator("md-dialog.site-search-dialog[open]");
  await dialog.locator("[data-search-tags] md-filter-chip").first().click();

  await expect(dialog.locator("[data-search-status]")).toHaveText(/résultat|Aucun article trouvé/);
  const placeholderLinks = dialog.locator('a[href^="/posts/pagefind-index-placeholder"]');
  await expect(placeholderLinks).toHaveCount(0);

  await dialog
    .getByRole("searchbox", { name: "Mot-clé, titre ou contenu" })
    .fill("pagefind-internal-placeholder-4d6af32b");
  await expect(dialog.locator("[data-search-status]")).toHaveText(/résultat|Aucun article trouvé/);
  await expect(placeholderLinks).toHaveCount(0);
});

test("renders only safe Pagefind markup and same-origin result links", async ({ page }) => {
  await page.addInitScript(() => {
    window.__pagefindModule = {
      filters: async () => ({ tag: {} }),
      search: async () => ({
        results: [
          {
            raw_url: "javascript:alert(1)",
            score: 2,
            data: async () => ({
              excerpt: "Résultat dangereux",
              title: "Lien dangereux",
              url: "javascript:alert(1)",
            }),
          },
          {
            raw_url: "/unsafe-metadata/",
            score: 2,
            data: async () => ({
              title: "Métadonnée dangereuse",
              url: "/unsafe-metadata/",
              meta: { url: "https://example.com/external" },
            }),
          },
          {
            raw_url: "/safe-result/",
            score: 1,
            data: async () => ({
              excerpt:
                'Extrait <mark data-unsafe="true">sûr</mark><img src=x onerror="window.__searchXss=true"><script>window.__searchXss=true</script>',
              title: "Résultat sûr",
              url: "/safe-result/",
              meta: { url: "/safe-result?source=search#details" },
            }),
          },
        ],
      }),
    };
  });

  await gotoRoute(page, "/");
  await openSearch(page);
  const dialog = page.locator("md-dialog.site-search-dialog[open]");
  await dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" }).fill("résultat sûr");

  const results = dialog.locator("[data-search-results]");
  await expect(results.locator("li")).toHaveCount(1);
  await expect(results.getByRole("link", { name: "Résultat sûr" })).toHaveAttribute(
    "href",
    "/safe-result?source=search#details",
  );
  const highlightedTerms = results.locator("mark");
  await expect(highlightedTerms).toHaveCount(2);
  await expect(results.getByText("sûr", { exact: true })).toHaveText("sûr");
  await expect
    .poll(() =>
      highlightedTerms.evaluateAll((marks) => marks.every((mark) => !mark.hasAttributes())),
    )
    .toBe(true);
  await expect(results.locator("img, script, style, template")).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean((window as typeof window & { __searchXss?: boolean }).__searchXss),
      ),
    )
    .toBe(false);
});

test("delays and aggregates the linear search progress indicator", async ({ page }) => {
  await page.addInitScript(() => {
    const searchResult = {
      results: [
        {
          score: 1,
          data: async () => ({
            excerpt: "Material test extrait",
            meta: { tags: "material" },
            title: "Material test",
            url: "/test/",
          }),
        },
      ],
    };
    window.__pagefindModule = {
      filters: async () => ({ tag: { material: 1 } }),
      search: () =>
        new Promise((resolve) => {
          const testWindow = window as typeof window & {
            __playwrightSearchStartedAt?: number;
            __resolvePlaywrightSearch?: () => void;
          };
          testWindow.__playwrightSearchStartedAt = performance.now();
          testWindow.__resolvePlaywrightSearch = () => resolve(searchResult);
        }),
    };
  });
  await gotoRoute(page, "/");
  await waitForNativeEnhancement(page, "[data-motion-toggle]");
  await page.locator(".site-motion-trigger").click();
  await openSearch(page);
  const searchPanel = page.locator(".site-search-dialog-content");
  const progress = searchPanel.locator("md-linear-progress.site-search-panel-progress");
  await expect(progress).toHaveAttribute("four-color", /^(?:|true)$/);
  await expect(progress).not.toHaveAttribute("data-loading-active", "");
  await searchPanel.locator("md-filter-chip").first().waitFor();
  const idleAnimation = await progress.evaluate((element) => {
    const indicator = element.shadowRoot?.querySelector(".primary-bar > .bar-inner");
    return {
      animationName: indicator ? getComputedStyle(indicator).animationName : "",
      animationPlayState: indicator ? getComputedStyle(indicator).animationPlayState : "",
      display: getComputedStyle(element).display,
      visibility: getComputedStyle(element).visibility,
    };
  });
  expect(idleAnimation.display).not.toBe("none");
  expect(idleAnimation.visibility).toBe("hidden");
  expect(idleAnimation.animationName).toContain("primary-indeterminate-scale");
  expect(idleAnimation.animationName).toContain("four-color");
  expect(idleAnimation.animationPlayState).toBe("running");
  await progress.evaluate((element) => {
    const testWindow = window as typeof window & {
      __playwrightSearchVisibilityChanges?: Array<{ at: number; hidden: boolean }>;
    };
    testWindow.__playwrightSearchVisibilityChanges = [];
    new MutationObserver(() => {
      testWindow.__playwrightSearchVisibilityChanges?.push({
        at: performance.now(),
        hidden: !element.hasAttribute("data-loading-active"),
      });
    }).observe(element, { attributeFilter: ["data-loading-active"], attributes: true });
  });
  await searchPanel.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" }).fill("Material");

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          typeof (
            window as typeof window & {
              __resolvePlaywrightSearch?: () => void;
            }
          ).__resolvePlaywrightSearch,
      ),
    )
    .toBe("function");
  await expect(progress).toBeVisible();
  await expect(progress).toHaveAttribute("data-loading-active", "");
  const revealDelay = await page.evaluate(() => {
    const testWindow = window as typeof window & {
      __playwrightSearchStartedAt?: number;
      __playwrightSearchVisibilityChanges?: Array<{ at: number; hidden: boolean }>;
    };
    const reveal = testWindow.__playwrightSearchVisibilityChanges?.find(({ hidden }) => !hidden);
    return reveal && testWindow.__playwrightSearchStartedAt !== undefined
      ? reveal.at - testWindow.__playwrightSearchStartedAt
      : 0;
  });
  expect(revealDelay).toBeGreaterThanOrEqual(180);
  await expect(searchPanel.locator("md-linear-progress:visible")).toHaveCount(1);
  await page.evaluate(() => {
    const testWindow = window as typeof window & {
      __playwrightSearchStartedAt?: number;
      __playwrightSearchVisibilityChanges?: Array<{ at: number; hidden: boolean }>;
      __resolvePlaywrightSearch?: () => void;
    };
    testWindow.__resolvePlaywrightSearch?.();
    delete testWindow.__playwrightSearchStartedAt;
    delete testWindow.__playwrightSearchVisibilityChanges;
    delete testWindow.__resolvePlaywrightSearch;
  });
  await expect(searchPanel.getByText("1 résultat.")).toBeVisible();
  await expect(progress).toBeHidden();
  await expect(progress).not.toHaveAttribute("data-loading-active", "");

  await page.evaluate(() => {
    const testWindow = window as typeof window & {
      __pagefindModule?: {
        filters(): Promise<Record<string, unknown>>;
        search(): Promise<unknown>;
      };
      __playwrightQuickSearchCompleted?: boolean;
      __playwrightSearchVisibilityChanges?: Array<{ at: number; hidden: boolean }>;
    };
    testWindow.__playwrightSearchVisibilityChanges = [];
    testWindow.__playwrightQuickSearchCompleted = false;
    if (!testWindow.__pagefindModule) return;
    testWindow.__pagefindModule.search = async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 50);
      });
      testWindow.__playwrightQuickSearchCompleted = true;
      return {
        results: [
          {
            score: 1,
            data: async () => ({
              excerpt: "Résultat rapide",
              meta: { tags: "material" },
              title: "Résultat rapide",
              url: "/quick/",
            }),
          },
        ],
      };
    };
  });
  await searchPanel.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" }).fill("Rapide");
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          (
            window as typeof window & {
              __playwrightQuickSearchCompleted?: boolean;
            }
          ).__playwrightQuickSearchCompleted,
        ),
      ),
    )
    .toBe(true);
  await page.waitForTimeout(220);
  await expect(progress).toBeHidden();
  expect(
    await page.evaluate(
      () =>
        (
          window as typeof window & {
            __playwrightSearchVisibilityChanges?: Array<{ hidden: boolean }>;
          }
        ).__playwrightSearchVisibilityChanges?.some(({ hidden }) => !hidden) ?? false,
    ),
  ).toBe(false);
});
