import {
  expect,
  test,
  gotoRoute,
  waitForNativeEnhancement,
  expectResolvedTheme,
  expectNoPageOverflow,
  pageRuntimeErrors,
} from "./site-fixture";
import type { Locator, Page } from "@playwright/test";
import { useClassicSearch } from "./site-search-helpers";

const endpoint = "**/api/blog-questions";
const article = {
  title: "Bienvenue sur ct-blog",
  url: "/posts/bienvenue-sur-ct-blog",
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const stored = JSON.parse(localStorage.getItem("ct-cookie-consent-v2") || "null");
    localStorage.setItem(
      "ct-cookie-consent-v2",
      JSON.stringify({
        ...stored,
        services: { ...stored?.services, "blog-ai": true },
      }),
    );
  });
});

for (const choice of ["missing", "refused", "unset"] as const) {
  test(`keeps the normal magnifier and local search in detailed mode when AI consent is ${choice}`, async ({
    page,
  }) => {
    await page.addInitScript((consentChoice) => {
      const state = JSON.parse(localStorage.getItem("ct-cookie-consent-v2") || "null");
      if (consentChoice === "unset") {
        localStorage.removeItem("ct-cookie-consent-v2");
      } else {
        if (consentChoice === "missing") delete state.services["blog-ai"];
        else state.services["blog-ai"] = false;
        localStorage.setItem("ct-cookie-consent-v2", JSON.stringify(state));
      }
    }, choice);
    let requests = 0;
    await page.route(endpoint, async (route) => {
      requests += 1;
      await route.fulfill({ json: { answer: "Unexpected", sources: [] } });
    });
    const { dialog, trigger } = await openSearch(page);
    await expect(trigger).toHaveAccessibleName("Rechercher");
    await expect(trigger.locator(".site-search-trigger-icon-search")).toBeVisible();
    await expect(trigger.locator(".site-search-aurora")).toBeHidden();
    await expect(trigger.locator("md-ripple.site-search-material-ripple")).toHaveJSProperty(
      "disabled",
      false,
    );
    const input = dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" });
    await input.fill("Pourquoi Gaia");
    await page.waitForTimeout(1700);
    await expect(dialog.locator("[data-search-ai]")).toBeHidden();
    expect(requests).toBe(0);
    await input.fill("Bienvenue");
    await expect(
      dialog.locator("[data-search-results]").getByRole("link", { name: article.title }),
    ).toBeVisible();
  });
}

test("accepts AI separately then cancels a pending question when consent is revoked in another tab", async ({
  page,
  context,
}) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requests = 0;
  await page.route(endpoint, async (route) => {
    requests += 1;
    await gate;
    await route
      .fulfill({ json: { answer: "Réponse tardive", sources: [article] } })
      .catch(() => {});
  });
  await gotoRoute(page, "/cookies");
  const aiSwitch = page.locator('[data-cookie-preference-service="blog-ai"]');
  await expect(aiSwitch).toHaveJSProperty("selected", true);
  await aiSwitch.click();
  await expect(aiSwitch).toHaveJSProperty("selected", false);
  await page.locator(".home-detail-trigger").click();
  const trigger = page.locator("[data-search-open]");
  await expect(trigger).toHaveAccessibleName("Rechercher");
  await expect(page.locator('[data-cookie-preference-service="giscus"]')).toHaveJSProperty(
    "selected",
    false,
  );
  await trigger.click();
  const dialog = page.locator("[data-search-dialog]");
  const input = dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" });
  await input.fill("Pourquoi Gaia");
  await page.waitForTimeout(1700);
  expect(requests).toBe(0);
  const otherPage = await context.newPage();
  try {
    await gotoRoute(otherPage, "/cookies");
    const otherAiSwitch = otherPage.locator('[data-cookie-preference-service="blog-ai"]');
    await expect(otherAiSwitch).toHaveJSProperty("selected", false);
    const requested = page.waitForRequest(endpoint);
    await otherAiSwitch.click();
    await expect(trigger).toHaveAccessibleName("Mode IA");
    // The question was entered while AI was disabled; accepting must schedule
    // it using the already completed local search, without another keystroke.
    await requested;
    const aborted = page.waitForEvent("requestfailed", {
      predicate: (request) => request.url().endsWith("/api/blog-questions"),
    });
    await otherAiSwitch.click();
    await aborted;
    release();
    await expect(trigger).toHaveAccessibleName("Rechercher");
    await expect(trigger.locator(".site-search-aurora")).toBeHidden();
    await expect(trigger.locator("md-ripple.site-search-material-ripple")).toHaveJSProperty(
      "disabled",
      false,
    );
    await expect(dialog.locator("[data-search-ai]")).toBeHidden();
    await expect(dialog.locator("[data-ai-answer]")).toBeEmpty();
    await input.fill("Comment fonctionne Gaia");
    await page.waitForTimeout(1700);
    expect(requests).toBe(1);
    await otherPage.reload();
    await expect(otherPage.locator('[data-cookie-preference-service="blog-ai"]')).toHaveJSProperty(
      "selected",
      false,
    );
    await expect(otherPage.locator("[data-search-open]")).toHaveAccessibleName("Rechercher");
  } finally {
    release();
    await otherPage.close();
  }
});

test("gives the simple search the same official Material hover, press and focus effects as its neighbours", async ({
  page,
}) => {
  await gotoRoute(page, "/");
  await waitForNativeEnhancement(page, "[data-home-detail-toggle]");
  const trigger = page.locator("[data-search-open]");
  const ripple = trigger.locator("md-ripple.site-search-material-ripple");
  const reference = page.locator(".home-detail-trigger");
  const referenceRipple = reference.locator("md-ripple");
  await expect(ripple).toHaveJSProperty("disabled", false);
  const statePaint = async (control: Locator, stateRipple: Locator) => {
    await control.hover();
    const surface = stateRipple.locator(".surface");
    await expect(surface).toHaveClass(/hovered/);
    const hover = await surface.evaluate((element) => {
      const style = getComputedStyle(element, "::before");
      return { color: style.backgroundColor, opacity: style.opacity };
    });
    await page.mouse.down();
    await expect(surface).toHaveClass(/pressed/);
    const press = await surface.evaluate((element) => {
      const style = getComputedStyle(element, "::after");
      return { color: style.backgroundImage, opacity: style.opacity };
    });
    // Cancel by leaving before releasing, so this comparison does not activate
    // either button or change the detail preference.
    await page.mouse.move(0, 0);
    await page.mouse.up();
    return { hover, press };
  };
  const materialPaint = await statePaint(reference, referenceRipple);
  expect(await statePaint(trigger, ripple)).toEqual(materialPaint);

  await page.keyboard.press("Tab");
  await reference.focus();
  const referenceRing = reference.locator("md-focus-ring");
  await expect(referenceRing).toBeVisible();
  const ringPaint = (ring: Locator) =>
    ring.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        color: style.outlineColor,
        width: style.outlineWidth,
        radius: style.borderTopLeftRadius,
      };
    });
  const materialRing = await ringPaint(referenceRing);
  await trigger.focus();
  const ring = trigger.locator("md-focus-ring.site-search-material-focus");
  await expect(ring).toBeVisible();
  expect(await ringPaint(ring)).toEqual(materialRing);
  await expect(trigger).toHaveCSS("outline-style", "none");

  await reference.click();
  await expect(page.locator("html")).toHaveAttribute("data-home-detail-view", "true");
  await expect(ripple).toHaveJSProperty("disabled", true);
  await expect(ripple).toBeHidden();
  await expect(ring).toBeHidden();
});

test("shows the original halo on hover with motion on or off and respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await gotoRoute(page, "/");
  await waitForNativeEnhancement(page, "[data-home-detail-toggle]");
  await page.locator(".home-detail-trigger").click();
  const root = page.locator("[data-site-search-trigger]");
  const trigger = root.locator("[data-search-open]");
  const layer = trigger.locator(".fZhNMe");
  await expect(root).toHaveAttribute("data-aurora-enhanced", "true");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await trigger.hover();
  const halo = trigger.locator(".CcxW7b.BznTFe");
  await expect(halo).toHaveCSS(
    "opacity",
    test.info().project.name.includes("dark") ? "0.9" : "0.6",
  );
  expect(
    await halo.evaluate((element) => {
      const style = getComputedStyle(element);
      return ["--BgHDjb", "--bFlrOb", "--HM63Tc", "--sjdAce", "--mWus4b"].map((property) =>
        style.getPropertyValue(property).trim(),
      );
    }),
  ).toEqual(["100px", "4px", "-1px", "4", "1.5"]);
  await expect(halo.locator(".eruMcc").first()).toHaveCSS("filter", "blur(4px)");
  await expect(layer).toHaveCSS("opacity", "1");
  expect(await layer.evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(
    0,
  );
  const staticBounds = (await trigger.boundingBox())!;
  for (const [horizontal, vertical] of [
    [0.65, 0.3],
    [0.35, 0.7],
  ]) {
    const clientX = Math.round(staticBounds.x + staticBounds.width * horizontal);
    const clientY = Math.round(staticBounds.y + staticBounds.height * vertical);
    await page.mouse.move(clientX, clientY);
    const expectedAngle =
      (180 / Math.PI) *
      Math.atan2(
        (clientY - staticBounds.y - staticBounds.height / 2) / 1.5,
        (clientX - staticBounds.x - staticBounds.width / 2) / 4,
      );
    // Pointer-driven feedback is synchronous: there is no animation to settle.
    const frame = await layer.evaluate((element) => ({
      mask: parseFloat(element.style.getPropertyValue("--q9niGe")) + 167,
      gradient: parseFloat(element.style.getPropertyValue("--cqcjz")) + 142,
      animations: element.getAnimations({ subtree: true }).length,
    }));
    expect(frame.mask).toBeCloseTo(expectedAngle, 3);
    expect(frame.gradient).toBeCloseTo(expectedAngle, 3);
    expect(frame.animations).toBe(0);
  }
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await page.mouse.move(0, 0);
  await expect(layer).toHaveCSS("opacity", "0");

  await page.locator(".site-motion-trigger").click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "on");
  await trigger.hover();
  await expect(layer).toHaveCSS("opacity", "1");
  const bounds = (await trigger.boundingBox())!;
  let lastExpectedAngle = 0;
  // The pill's rounded corners are outside its pointer hit area. Stay within
  // its straight section and test opposite directions with Google's 4×1.5 geometry.
  for (const [horizontal, vertical] of [
    [0.65, 0.3],
    [0.35, 0.7],
  ]) {
    const clientX = Math.round(bounds.x + bounds.width * horizontal);
    const clientY = Math.round(bounds.y + bounds.height * vertical);
    await page.mouse.move(clientX, clientY);
    await expect.poll(() => trigger.evaluate((element) => element.matches(":hover"))).toBe(true);
    const expectedAngle =
      (180 / Math.PI) *
      Math.atan2(
        (clientY - bounds.y - bounds.height / 2) / 1.5,
        (clientX - bounds.x - bounds.width / 2) / 4,
      );
    lastExpectedAngle = expectedAngle;
    await expect
      .poll(() =>
        layer.evaluate((element, target) => {
          const angle = () => parseFloat(element.style.getPropertyValue("--q9niGe"));
          const difference = (a: number, b: number) =>
            Math.abs(((((a - b + 180) % 360) + 360) % 360) - 180);
          const first = angle();
          return new Promise<number>((resolve) => {
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                const current = angle();
                // Both target error and frame-to-frame movement must have settled.
                resolve(Math.max(difference(current + 167, target), difference(current, first)));
              }),
            );
          });
        }, expectedAngle),
      )
      .toBeLessThan(3);
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  // emulateMedia updates CSS before the asynchronous MediaQueryList change
  // listener has necessarily cancelled Aurora's existing WAAPI animation.
  await expect
    .poll(() => layer.evaluate((element) => element.getAnimations({ subtree: true }).length))
    .toBe(0);
  await expect(layer).toHaveCSS("opacity", "1");
  const reducedFrame = () =>
    layer.evaluate((element) => ({
      mask: parseFloat(element.style.getPropertyValue("--q9niGe")) + 167,
      gradient: parseFloat(element.style.getPropertyValue("--cqcjz")) + 142,
      animations: element.getAnimations({ subtree: true }).length,
    }));
  expect((await reducedFrame()).mask).toBeCloseTo(lastExpectedAngle, 3);
  const clientX = Math.round(bounds.x + bounds.width * 0.65);
  const clientY = Math.round(bounds.y + bounds.height * 0.3);
  await page.mouse.move(clientX, clientY);
  const expectedAngle =
    (180 / Math.PI) *
    Math.atan2(
      (clientY - bounds.y - bounds.height / 2) / 1.5,
      (clientX - bounds.x - bounds.width / 2) / 4,
    );
  const frame = await reducedFrame();
  expect(frame.mask).toBeCloseTo(expectedAngle, 3);
  expect(frame.gradient).toBeCloseTo(expectedAngle, 3);
  expect(frame.animations).toBe(0);
  await page.mouse.move(0, 0);
  await expect(layer).toHaveCSS("opacity", "0");
});

test("paints the complete native AI button before scripts and never exposes a bare halo on refresh", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("home-detail-view-v1", "true");
    localStorage.setItem("site-motion-preference", "on");
  });
  let releaseScripts: () => void = () => {};
  const scriptsReady = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route("**/_astro/*.js", async (route) => {
    await scriptsReady;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const trigger = page.locator("[data-search-open]");
  try {
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAccessibleName("Mode IA");
    await expect(trigger).toBeDisabled();
    await expect(trigger).toHaveCSS("opacity", "1");
    await expect(trigger.locator(".bvUkz")).toHaveCSS("height", "36px");
    await expect(trigger.locator(".fZhNMe")).toHaveCSS("opacity", "0");
    const paint = await trigger.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const surface = element.querySelector<HTMLElement>(".bvUkz")!;
      return {
        background: getComputedStyle(surface).backgroundColor,
        surfaceWidth: surface.getBoundingClientRect().width,
        buttonWidth: bounds.width,
        runningAnimations: element.getAnimations({ subtree: true }).length,
      };
    });
    expect(paint.background).not.toBe("rgba(0, 0, 0, 0)");
    expect(paint.surfaceWidth).toBe(paint.buttonWidth);
    expect(paint.runningAnimations).toBe(0);
  } finally {
    releaseScripts();
  }
  await expect(page.locator("[data-site-search-trigger]")).toHaveAttribute(
    "data-search-loader-armed",
    "true",
  );
  await expect(trigger).toBeEnabled();
});

test("keeps the normal magnifier before scripts when an old consent has no AI choice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("home-detail-view-v1", "true");
    const stored = JSON.parse(localStorage.getItem("ct-cookie-consent-v2") || "null");
    delete stored.services["blog-ai"];
    localStorage.setItem("ct-cookie-consent-v2", JSON.stringify(stored));
  });
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/_astro/*.js", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const trigger = page.locator("[data-search-open]");
  try {
    await expect(trigger).toHaveAccessibleName("Rechercher");
    await expect(trigger).toBeDisabled();
    await expect(trigger.locator(".bvUkz")).toHaveCSS("height", "40px");
    await expect(trigger.locator(".site-search-trigger-icon-ai")).toBeHidden();
    await expect(trigger.locator(".site-search-aurora")).toBeHidden();
  } finally {
    release();
  }
  await expect(trigger).toBeEnabled();
  await expect(trigger).toHaveAccessibleName("Rechercher");
});

async function openSearch(page: Page, detailed = true, path = "/") {
  await gotoRoute(page, path);
  await waitForNativeEnhancement(page, "[data-home-detail-toggle]");
  if (detailed) {
    await page.locator(".home-detail-trigger").click();
    await expect(page.locator("html")).toHaveAttribute("data-home-detail-view", "true");
  }
  const trigger = page.locator("[data-search-open]");
  await trigger.click();
  const dialog = page.locator("[data-search-dialog]");
  await expect(page.getByRole("dialog", { name: "Recherche", exact: true })).toBeVisible();
  await expect(dialog).toBeVisible();
  await expect(trigger).toBeEnabled();
  await useClassicSearch(dialog);
  return { dialog, trigger };
}

async function openAi(page: Page, path = "/") {
  const { dialog, trigger } = await openSearch(page, true, path);
  await expect(trigger).toHaveAccessibleName("Mode IA");
  await expect(trigger.locator(".site-search-trigger-label-ai")).toBeVisible();
  const input = dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" });
  await expect(input).toBeVisible();
  return { dialog, trigger, input };
}

test("keeps article search visible in both modes and does not ask AI for titles or keywords", async ({
  page,
}) => {
  const requests: unknown[] = [];
  await page.route(endpoint, async (route) => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({ json: { answer: "Réponse inattendue", sources: [] } });
  });
  const { dialog, trigger } = await openSearch(page, false);
  await expect(trigger).toHaveAccessibleName("Rechercher");
  const search = dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" });
  await search.fill("De quoi parle le blog ?");
  await page.waitForTimeout(1700);
  expect(requests).toHaveLength(0);
  await search.fill("Bienvenue");
  await page.getByRole("button", { name: "Fermer la recherche" }).click();
  await page.locator(".home-detail-trigger").click();
  await trigger.click();
  await expect(search).toHaveValue("Bienvenue");
  await expect(
    dialog.locator("[data-search-results]").getByRole("link", { name: article.title }),
  ).toBeVisible();
  await page.waitForTimeout(1700);
  await expect(dialog.locator("[data-search-ai]")).toBeHidden();
  expect(requests).toHaveLength(0);
});

test("answers automatically without punctuation and keeps search available with safe article links", async ({
  page,
}) => {
  const requests: unknown[] = [];
  await page.route(endpoint, async (route) => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({
      json: {
        answer: "<img src=x onerror=alert(1)> Le blog rassemble des articles.",
        sources: [
          article,
          article,
          { title: "Article imbriqué", url: "/posts/guide/article" },
          { title: "Externe", url: "https://example.com/posts/test" },
          { title: "Autre page", url: "/cookies" },
          { title: "Requête", url: "/posts/test?redirect=https://example.com" },
          { title: "Script", url: "javascript:alert(1)" },
        ],
      },
    });
  });
  const { dialog, input } = await openAi(page);
  await input.fill("Pourquoi Gaia");
  expect(requests).toHaveLength(0);
  await expect(dialog.locator("[data-ai-answer]")).toHaveText(
    "<img src=x onerror=alert(1)> Le blog rassemble des articles.",
  );
  expect(requests).toEqual([{ question: "Pourquoi Gaia" }]);
  await expect(dialog.locator("[data-ai-answer] img")).toHaveCount(0);
  const sources = dialog.getByRole("navigation", { name: "Source(s)", exact: true });
  await expect(sources.getByRole("link")).toHaveCount(2);
  await expect(sources.locator("md-assist-chip")).toHaveCount(2);
  await expect(sources.getByRole("link", { name: article.title })).toHaveAttribute(
    "href",
    article.url,
  );
  await expect(sources.getByRole("link", { name: "Article imbriqué" })).toHaveAttribute(
    "href",
    "/posts/guide/article",
  );
  await expect(dialog.locator("[data-ai-status]")).toHaveText("Réponse disponible ci-dessous.");
  await expect(dialog.locator("[data-ai-status]")).toHaveClass(/sr-only/);
  await expect(dialog.getByRole("heading", { name: "OpenAI GPT-6 Luna" })).toBeVisible();
  await expect(
    dialog.getByText(
      "Réponse générée par IA : vérifiez les articles cités et croisez les sources.",
    ),
  ).toBeVisible();
});

test("shows failures and lets the reader retry the same question", async ({ page }) => {
  // The deliberate 429 has one expected browser resource diagnostic. Keep every
  // other console warning/error, including an identical status from another URL.
  page.on("console", (message) => {
    if (
      message.type() !== "error" ||
      !message.location().url.endsWith("/api/blog-questions") ||
      message.text() !==
        "Failed to load resource: the server responded with a status of 429 (Too Many Requests)"
    ) {
      return;
    }
    const issues = pageRuntimeErrors.get(page);
    const index = issues?.indexOf(message.text()) ?? -1;
    if (issues && index >= 0) issues.splice(index, 1);
  });
  let requests = 0;
  await page.route(endpoint, async (route) => {
    requests += 1;
    await route.fulfill(
      requests === 1
        ? { status: 429, json: { error: "Trop de questions. Réessayez dans un instant." } }
        : { json: { answer: "Le blog présente ses articles.", sources: [article] } },
    );
  });
  const { dialog, input } = await openAi(page);
  await input.fill("Que présente le blog ?");
  await expect(dialog.locator("[data-ai-status]")).toHaveText(
    "Trop de questions. Réessayez dans un instant.",
  );
  await expect(input).toBeEnabled();
  await dialog.getByRole("button", { name: "Réessayer", exact: true }).click();
  await expect(dialog.locator("[data-ai-answer]")).toHaveText("Le blog présente ses articles.");
  await expect(dialog.getByRole("button", { name: "Réessayer", exact: true })).toBeHidden();
  expect(requests).toBe(2);
});

test("cancels a pending question when detailed mode is disabled", async ({ page }) => {
  let resolveResponse: (() => void) | undefined;
  const responseGate = new Promise<void>((resolve) => {
    resolveResponse = resolve;
  });
  await page.route(endpoint, async (route) => {
    await responseGate;
    await route
      .fulfill({ json: { answer: "Réponse tardive", sources: [article] } })
      .catch(() => {});
  });
  const { dialog, input } = await openAi(page);
  await input.fill("Pourquoi ce blog existe ?");
  const request = page.waitForRequest(endpoint);
  await request;
  await expect(dialog.locator("[data-search-ai]")).toHaveAttribute("aria-busy", "true");
  await expect(input).toBeEnabled();
  const requestFailed = page.waitForEvent("requestfailed", {
    predicate: (failed) => failed.url().endsWith("/api/blog-questions"),
  });
  // The dialog makes background controls inert. Programmatically exercising the
  // real toggle reproduces a preference change without dismissing the modal.
  await page
    .locator(".home-detail-trigger")
    .evaluate((element) => (element as HTMLElement).click());
  await requestFailed;
  resolveResponse?.();
  await expect(dialog.locator("[data-search-ai]")).toBeHidden();
  await expect(dialog.locator("[data-ai-answer]")).toBeEmpty();
  await expect(dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" })).toBeVisible();
});

test("cancels the answer when the reader resumes an ordinary article search", async ({ page }) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(endpoint, async (route) => {
    await gate;
    await route
      .fulfill({ json: { answer: "Réponse périmée", sources: [article] } })
      .catch(() => {});
  });
  const { dialog, input } = await openAi(page);
  const requested = page.waitForRequest(endpoint);
  await input.fill("De quoi parle le blog ?");
  await requested;
  await expect(input).toBeEnabled();
  const aborted = page.waitForEvent("requestfailed", {
    predicate: (request) => request.url().endsWith("/api/blog-questions"),
  });
  await input.fill("Bienvenue");
  await aborted;
  release();
  await expect(
    dialog.locator("[data-search-results]").getByRole("link", { name: article.title }),
  ).toBeVisible();
  await expect(dialog.locator("[data-search-ai]")).toBeHidden();
  await expect(dialog.locator("[data-ai-answer]")).toBeEmpty();
});

test("reuses a recent answer without another paid request", async ({ page }) => {
  let requests = 0;
  await page.route(endpoint, async (route) => {
    requests += 1;
    await route.fulfill({ json: { answer: "Un carnet de notes.", sources: [article] } });
  });
  const { dialog, input } = await openAi(page);
  await input.fill("De quoi parle le blog ?");
  await expect(dialog.locator("[data-ai-answer]")).toHaveText("Un carnet de notes.");
  await input.fill("Bienvenue");
  await expect(dialog.locator("[data-search-ai]")).toBeHidden();
  await input.fill("De quoi parle le blog ?");
  await expect(dialog.locator("[data-ai-answer]")).toHaveText("Un carnet de notes.");
  expect(requests).toBe(1);
});

test("clears the question with Escape then closes and restores trigger focus", async ({ page }) => {
  const { dialog, trigger, input } = await openAi(page);
  await input.fill("Question temporaire");
  await input.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(input).toHaveValue("");
  await input.press("Escape");
  await expect(dialog).toBeHidden();
  await expect
    .poll(() => trigger.evaluate((element) => element.matches(":focus-within")))
    .toBe(true);
});

test("clears the answer on closing without automatic halo animation in reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(endpoint, (route) =>
    route.fulfill({ json: { answer: "Une réponse temporaire.", sources: [article] } }),
  );
  const { dialog, trigger, input } = await openAi(page);
  await input.fill("Quel est le but de ce blog ?");
  await expect(dialog.locator("[data-ai-answer]")).toHaveText("Une réponse temporaire.");
  expect(
    await page
      .locator(".site-search-aurora")
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
  await page.getByRole("button", { name: "Fermer la recherche" }).click();
  await expect(dialog).toBeHidden();
  await trigger.click();
  await expect(input).toHaveValue("Quel est le but de ce blog ?");
  await expect(dialog.locator("[data-ai-result]")).toBeHidden();
});

for (const narrow of [false, true]) {
  test(`keeps the AI response readable in the active theme ${narrow ? "at 320 px" : "at the project viewport"}`, async ({
    page,
  }) => {
    if (narrow) await page.setViewportSize({ width: 320, height: 664 });
    const longTitle = `Article ${"trèslong".repeat(24)}`;
    await page.route(endpoint, (route) =>
      route.fulfill({
        json: {
          answer: `Les articles présentent le blog.\n\n${"Un passage qui doit rester lisible. ".repeat(12)}`,
          sources: [{ ...article, title: longTitle }],
        },
      }),
    );
    const { dialog, trigger, input } = await openAi(page);
    await expectResolvedTheme(page);
    const pill = await trigger.boundingBox();
    expect(pill).not.toBeNull();
    expect(pill!.width).toBeGreaterThanOrEqual(85);
    expect(pill!.height).toBe(36);
    expect(pill!.x).toBeGreaterThanOrEqual(0);
    expect(pill!.x + pill!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(
      await trigger.locator(".site-search-trigger-label-ai").evaluate((element) => {
        return element.scrollWidth <= element.clientWidth;
      }),
    ).toBe(true);
    await input.fill("Que présentent les articles ?");
    await expect(dialog.locator("[data-ai-result]")).toBeVisible();
    await expect(dialog.getByRole("link", { name: longTitle })).toBeVisible();
    await expectNoPageOverflow(page);

    const layout = await dialog.evaluate((element) => {
      const bounds = element.shadowRoot!.querySelector("dialog")!.getBoundingClientRect();
      const content = element.querySelector<HTMLElement>(".site-search-dialog-content")!;
      const field = element.querySelector<HTMLElement>(".site-search-panel-field")!;
      const results = element
        .querySelector<HTMLElement>("[data-search-results]")!
        .getBoundingClientRect();
      const answer = element
        .querySelector<HTMLElement>("[data-search-ai]")!
        .getBoundingClientRect();
      return {
        left: bounds.left,
        right: bounds.right,
        viewport: window.innerWidth,
        contentOverflow: content.scrollWidth - content.clientWidth,
        fieldOverflow: field.scrollWidth - field.clientWidth,
        resultsBottom: results.bottom,
        answerTop: answer.top,
      };
    });
    expect(layout.left).toBeGreaterThanOrEqual(0);
    expect(layout.right).toBeLessThanOrEqual(layout.viewport + 1);
    expect(layout.contentOverflow).toBeLessThanOrEqual(2);
    expect(layout.fieldOverflow).toBeLessThanOrEqual(2);
    expect(layout.answerTop).toBeGreaterThanOrEqual(layout.resultsBottom);

    const contrasts = await dialog.evaluate((element) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true })!;
      const luminance = (color: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const channels = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => {
          const normalized = value / 255;
          return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
        });
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
      };
      const background = luminance(
        getComputedStyle(element).getPropertyValue("--md-dialog-container-color"),
      );
      return [
        ".site-search-ai-answer-text",
        ".site-search-ai-note",
        ".site-search-ai-sources md-assist-chip",
      ].map((selector) => {
        const target = element.querySelector(selector)!;
        const label = target.shadowRoot?.querySelector(".label") ?? target;
        const foreground = luminance(getComputedStyle(label).color);
        return (
          (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
        );
      });
    });
    for (const contrast of contrasts) expect(contrast).toBeGreaterThanOrEqual(4.5);
  });
}

for (const withAnswer of [false, true]) {
  test(`keeps the search modal and its ${withAnswer ? "answer" : "empty search"} within the frame when resizing the desktop window`, async ({
    page,
  }) => {
    test.skip(test.info().project.name.includes("mobile"), "Desktop window resizing.");
    await page.setViewportSize({ width: 1440, height: 1100 });
    const answer =
      "C’est un carnet de notes pour garder trace d’idées, d’outils et d’expérimentations. On y trouve notamment des retours d’expérience, des détails d’implémentation et de la veille technique.";
    await page.route(endpoint, (route) => route.fulfill({ json: { answer, sources: [article] } }));
    const { dialog } = await openSearch(page, withAnswer, withAnswer ? "/cookies" : "/");
    const input = dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" });
    if (withAnswer) {
      await input.fill("C’est quoi ce blog ?");
      await expect(dialog.locator("[data-ai-answer]")).toHaveText(answer);
    }
    // Stay above the mobile breakpoint: crossing it used to invalidate the stale
    // inherited viewport lengths and hide the desktop-only WebKit regression.
    for (const [width, height] of [
      [1440, 1100],
      [1000, 560],
      [780, 420],
      [1200, 760],
      [900, 520],
      [1440, 1100],
    ]) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(() =>
          dialog.evaluate((host) => {
            // md-dialog itself is display:contents; its zero rect cannot detect clipping.
            const surface = host.shadowRoot!.querySelector("dialog")!.getBoundingClientRect();
            const scroller = host.shadowRoot!.querySelector(".scroller")!;
            const content = host.querySelector<HTMLElement>(".site-search-dialog-content")!;
            const close = host.querySelector("[data-search-close]")!.getBoundingClientRect();
            const input = host.querySelector("[data-search-input]")!.getBoundingClientRect();
            const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
            // Native dialogs center within the layout area, excluding a stable
            // scrollbar gutter on Linux even when innerWidth includes it.
            const layoutWidth = document.documentElement.getBoundingClientRect().width;
            return Math.max(
              Math.abs(surface.width - Math.min(50 * rem, layoutWidth - 2 * rem)),
              Math.abs(surface.left - (layoutWidth - surface.width) / 2),
              rem - surface.top,
              surface.bottom - (window.innerHeight - rem),
              Math.abs(content.clientWidth - scroller.clientWidth),
              content.scrollWidth - scroller.clientWidth,
              content.getBoundingClientRect().right - surface.right,
              close.right - surface.right,
              surface.top - close.top,
              input.right - surface.right,
            );
          }),
        )
        .toBeLessThanOrEqual(1);
      await expect(input).toHaveValue(withAnswer ? "C’est quoi ce blog ?" : "");
      if (withAnswer) await expect(dialog.locator("[data-ai-answer]")).toHaveText(answer);
    }
    await test.info().attach("search-after-window-resize", {
      body: await page.screenshot(),
      contentType: "image/png",
    });
    await dialog.getByRole("button", { name: "Fermer la recherche" }).click();
    await expect(dialog).toBeHidden();
  });
}
