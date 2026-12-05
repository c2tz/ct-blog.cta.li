import {
  expect,
  test,
  SOURCE_IMAGE_SELECTOR,
  DIALOG_SELECTOR,
  expectFocusWithin,
  pressTabAndExpectFocus,
  expectMaterialAria,
  expectPopoverOpen,
  waitForLightboxController,
  openLightbox,
  mouseDrag,
  tap,
  swipe,
  expectImageContained,
} from "./image-preview-fixture";
import { waitForAppReady } from "./site-fixture";

test("the photo fills the freed space when gallery controls are hidden", async ({
  page,
  browserName,
}) => {
  test.skip(
    !(await page.evaluate(() => matchMedia("(hover: hover) or (pointer: fine)").matches)),
    "Desktop-only filmstrip reserve",
  );
  await page.setViewportSize({ width: 1440, height: 565 });
  await page.goto("/posts/gaia-voie-lactee-memoire-scientifique", {
    waitUntil: "domcontentloaded",
  });
  const first = page.locator(SOURCE_IMAGE_SELECTOR).first();
  await expect(first).toHaveAttribute("aria-haspopup", "dialog");
  if (browserName === "firefox") {
    await expect(page.locator("html")).toHaveCSS("overflow-x", "visible");
    await expect(page.locator("body")).toHaveCSS("overflow-y", "visible");
  }
  await first.click();
  await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
  const dialog = page.locator(DIALOG_SELECTOR);
  const photo = dialog.locator("[data-image-dialog-image]");
  const toolbar = dialog.locator("[data-image-dialog-toolbar]");
  const filmstrip = dialog.locator("[data-image-dialog-filmstrip]");
  const visibleFit = () =>
    photo.evaluate((element: HTMLImageElement) => {
      const { width, height, top } = element.getBoundingClientRect();
      const spare = Number.parseFloat(getComputedStyle(element).paddingBottom);
      const canvasHeight = height - spare;
      const scale = Math.min(width / element.naturalWidth, canvasHeight / element.naturalHeight);
      return {
        width: element.naturalWidth * scale,
        height: element.naturalHeight * scale,
        centerY: top + canvasHeight / 2,
        stageHeight: height,
      };
    });

  await expect(filmstrip).toBeVisible();
  await expect(photo).toHaveJSProperty("naturalWidth", 2000);
  await expect(photo).toHaveCSS("object-fit", "contain");
  await expect(photo).toHaveCSS("padding-bottom", "68px");
  const source = await photo.getAttribute("src");
  const initial = await visibleFit();
  await photo.click();
  await expect(filmstrip).toBeHidden();
  await expect(toolbar).toHaveAttribute("inert", "");
  await expect(photo).toHaveCSS("padding-bottom", "0px");
  const expanded = await visibleFit();
  expect(expanded.height).toBeCloseTo(expanded.stageHeight, 0);
  expect(expanded.height - initial.height).toBeCloseTo(68, 0);
  expect(expanded.width).toBeGreaterThan(initial.width);
  expect(expanded.centerY - initial.centerY).toBeCloseTo(34, 0);
  await expect(photo).toHaveAttribute("src", source!);

  const status = dialog.locator("[data-image-status]");
  const stage = dialog.locator("[data-image-dialog-stage]");
  await expect(stage).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(status).toHaveText(/^Image 2 sur 3/);
  await page.keyboard.press("ArrowLeft");
  await expect(status).toHaveText(/^Image 1 sur 3/);
  await mouseDrag(page, stage, -240, 0);
  await expect(status).toHaveText(/^Image 2 sur 3/);
  await page.keyboard.press("ArrowLeft");
  await expect(status).toHaveText(/^Image 1 sur 3/);
  await expect(photo).toHaveCSS("padding-bottom", "0px");
  await expect(filmstrip).toBeHidden();

  await photo.click({ position: { x: 400, y: 200 } });
  await expect(photo).toHaveCSS("padding-bottom", "68px");
  expect(await visibleFit()).toEqual(initial);
  await photo.click();
  await expect(photo).toHaveCSS("padding-bottom", "0px");

  // The keyboard must still recover the controls when they are hidden.
  await page.keyboard.press("Tab");
  await expect(filmstrip).toBeVisible();
  await expect(photo).toHaveCSS("padding-bottom", "68px");
  expect(await visibleFit()).toEqual(initial);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveJSProperty("open", false);
  if (browserName === "firefox") {
    await expect(page.locator("html")).toHaveCSS("overflow-x", "visible");
    await expect(page.locator("body")).toHaveCSS("overflow-y", "visible");
  }
});

test("uses the independent animation preference when lazily opening both image dialogs", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const toggle = page.locator(".site-motion-trigger");
  await page.locator(".home-detail-trigger").click();
  const { dialog } = await openLightbox(page);
  const information = page.locator("[data-image-information-dialog]");
  await expect(dialog).toHaveJSProperty("quick", true);
  await dialog.locator("[data-image-information]").click();
  await expect(information).toHaveJSProperty("open", true);
  await expect(information).toHaveJSProperty("quick", true);
  await page.keyboard.press("Escape");
  await expect(information).toHaveJSProperty("open", false);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveJSProperty("open", false);
  await toggle.click();
  await expect(dialog).toHaveJSProperty("quick", false);
  await expect(information).toHaveJSProperty("quick", false);
  await openLightbox(page);
  await expect(dialog).toHaveJSProperty("quick", false);
  await page.keyboard.press("Escape");
});

test("keeps native lazy loading without an artificial image blur", async ({ page }) => {
  await page.goto("/posts/mdx-smoke-test", { waitUntil: "domcontentloaded" });

  const images = page.locator(".site-prose img");
  await expect(images).toHaveCount(2);
  await expect
    .poll(() =>
      images.evaluateAll((elements) =>
        elements.map((element) => {
          const image = element as HTMLImageElement;
          return {
            filter: getComputedStyle(image).filter,
            loading: image.loading,
            revealClass: image.classList.contains("blog-image-reveal"),
            revealState: image.dataset.imageRevealState ?? null,
            tooltipAnchor: image.dataset.tooltipAnchor ?? null,
          };
        }),
      ),
    )
    .toEqual([
      {
        filter: "none",
        loading: "lazy",
        revealClass: false,
        revealState: null,
        tooltipAnchor: "cursor",
      },
      {
        filter: "none",
        loading: "lazy",
        revealClass: false,
        revealState: null,
        tooltipAnchor: "cursor",
      },
    ]);
});

test("keeps lightbox source images in the keyboard order", async ({ page }) => {
  const image = page.locator(SOURCE_IMAGE_SELECTOR).first();

  await expect(image).toHaveAttribute("role", "button");
  await expect(image).toHaveAttribute("tabindex", "0");
  await expect(image).toHaveAttribute("aria-haspopup", "dialog");
  await image.focus();
  await expect(image).toBeFocused();
});

test("shares image eligibility between keyboard preparation, the loader and the gallery", async ({
  page,
}) => {
  const source = await page.locator(SOURCE_IMAGE_SELECTOR).first().getAttribute("src");
  expect(source).toBeTruthy();
  const fixtureImage = (name: string, attributes = "") =>
    `<img src="${source}" alt="${name}" data-candidate="${name}" width="300" height="146" ${attributes}>`;
  const fixture = [
    `<a>${fixtureImage("anchor")}</a>`,
    `<a href="#image-link-target">${fixtureImage("link")}</a>`,
    `<div data-no-image-dialog>${fixtureImage("excluded-parent")}</div>`,
    fixtureImage("excluded-image", "data-no-image-dialog"),
    fixtureImage("plain"),
  ].join("");

  await page.route("**/posts/mdx-smoke-test", async (route) => {
    const response = await route.fetch();
    let replacedImages = 0;
    const body = (await response.text()).replace(
      /<img\b(?=[^>]*\bdata-image-dialog(?:\s|>))[^>]*>/g,
      () => (++replacedImages === 1 ? fixture : ""),
    );
    expect(replacedImages).toBe(2);
    await route.fulfill({ response, body });
  });
  const previewRequests: string[] = [];
  page.on("request", (request) => {
    if (/\/_astro\/image-preview\.[^/.]+\.js$/.test(new URL(request.url()).pathname)) {
      previewRequests.push(request.url());
    }
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForAppReady(page);

  const anchorImage = page.locator('[data-candidate="anchor"]');
  const dialog = page.locator(DIALOG_SELECTOR);
  await expect(anchorImage).toHaveAttribute("role", "button");
  await expect(anchorImage).toHaveAttribute("tabindex", "0");
  await expect(page.locator('[data-candidate="plain"]')).toHaveAttribute("role", "button");

  const checkExcludedImages = async () => {
    for (const name of ["link", "excluded-parent", "excluded-image"]) {
      const image = page.locator(`[data-candidate="${name}"]`);
      await expect(image).not.toHaveAttribute("role");
      await expect(image).not.toHaveAttribute("tabindex");
      await image.click();
      await expect(dialog).not.toHaveAttribute("open");
    }
    await expect(page).toHaveURL(/#image-link-target$/);
  };

  await checkExcludedImages();
  expect(previewRequests).toEqual([]);
  await anchorImage.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toHaveJSProperty("open", true);
  expect(previewRequests).toHaveLength(1);
  await expect(dialog.locator("[data-image-status]")).toHaveText("Image 1 sur 2 : anchor");
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator("[data-image-status]")).toHaveText("Image 2 sur 2 : plain");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveJSProperty("open", false);
  await expect(anchorImage).toBeFocused();
  await checkExcludedImages();
});

test("opens once from the cold loader without replaying the activation event", async ({ page }) => {
  const image = page.locator(SOURCE_IMAGE_SELECTOR).first();
  const dialog = page.locator(DIALOG_SELECTOR);
  await page.evaluate(() => {
    Reflect.set(window, "__imageActivationCount", 0);
    document.addEventListener(
      "click",
      (event) => {
        if (event.composedPath().some((node) => node instanceof HTMLImageElement)) {
          Reflect.set(
            window,
            "__imageActivationCount",
            Reflect.get(window, "__imageActivationCount") + 1,
          );
        }
      },
      { capture: true },
    );
  });

  await image.dispatchEvent("click");
  await expect(dialog).toHaveJSProperty("open", true);
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "__imageActivationCount")))
    .toBe(1);
});

test("keeps the toolbar and active thumbnail in the modal keyboard cycle", async ({ page }) => {
  const { dialog, nativeDialog } = await openLightbox(page);
  const toolbar = dialog.locator("[data-image-dialog-toolbar]");
  const informationButton = toolbar.locator("[data-image-information]");
  const closeButton = toolbar.locator("[data-image-close]");
  const image = dialog.locator("[data-image-dialog-image]");

  await expect(nativeDialog).toHaveAccessibleName("Aperçu de l’image : konachan-382339.jpg");
  await expect(image).toHaveAttribute("alt", "konachan-382339.jpg");
  await expect(toolbar).toHaveRole("toolbar");
  await expect(toolbar).toHaveAccessibleName("Commandes de l’image");
  await expect(toolbar.getByRole("button")).toHaveCount(2);
  await expect(toolbar.getByRole("button", { name: "Afficher les informations" })).toBeVisible();
  await expectMaterialAria(informationButton, "aria-haspopup", "dialog");
  await expectMaterialAria(informationButton, "aria-expanded", "false");
  await expect(toolbar.getByRole("button", { name: "Fermer", exact: true })).toBeVisible();
  await expect(informationButton).toHaveAttribute("type", "button");
  await expect(closeButton).toHaveAttribute("type", "button");
  await expect(closeButton).toHaveAttribute("data-tooltip-suppress-pointer-focus", "true");
  await expectPopoverOpen(page.locator("[data-site-tooltip-surface]"), false);
  await expect(dialog.locator("[data-image-zoom], [data-image-real-size], md-menu")).toHaveCount(0);

  await expectFocusWithin(closeButton);
  await pressTabAndExpectFocus(closeButton, informationButton);
  const touchOnly = await page.evaluate(
    () => matchMedia("(hover: none) and (pointer: coarse)").matches,
  );
  if (touchOnly) {
    await pressTabAndExpectFocus(informationButton, closeButton);
  } else {
    const selectedThumbnail = dialog.locator("[data-image-thumbnail][aria-current=true]");
    await expect(selectedThumbnail).toHaveAttribute("data-image-thumbnail", "0");
    const previous = dialog.getByRole("button", { name: "Image précédente" });
    const next = dialog.getByRole("button", { name: "Image suivante" });
    await pressTabAndExpectFocus(informationButton, previous);
    await pressTabAndExpectFocus(previous, next);
    await pressTabAndExpectFocus(next, selectedThumbnail);
    const zoomSlider = dialog.getByRole("slider", { name: "Zoom de la photo" });
    const zoomIn = dialog.getByRole("button", { name: "Zoom avant" });
    await pressTabAndExpectFocus(selectedThumbnail, zoomSlider);
    await pressTabAndExpectFocus(zoomSlider, zoomIn);
    await pressTabAndExpectFocus(zoomIn, closeButton);
    await pressTabAndExpectFocus(closeButton, zoomIn, "Shift+Tab");
    await pressTabAndExpectFocus(zoomIn, closeButton);
  }
  await informationButton.dispatchEvent("pointerdown", { button: 0, pointerType: "mouse" });
  await informationButton.locator("button").focus();
  await page.waitForTimeout(60);
  await expectFocusWithin(informationButton);

  const initialAlt = await image.getAttribute("alt");
  await page.keyboard.press("ArrowRight");
  await expect(image).toHaveAttribute("alt", initialAlt ?? "");
  await expect(dialog.locator("[data-image-status]")).toHaveText(
    "Image 2 sur 2 : konachan-382339.jpg",
  );
});

test("moves the floating image controls without intercepting their buttons", async ({ page }) => {
  const { dialog } = await openLightbox(page);
  const toolbar = dialog.locator("[data-image-dialog-toolbar]");
  const informationButton = toolbar.locator("[data-image-information]");
  const closeButton = toolbar.locator("[data-image-close]");
  const informationDialog = page.locator("[data-image-information-dialog]");

  const before = await toolbar.boundingBox();
  expect(before).not.toBeNull();
  if (!before) return;

  // The toolbar's padding is the drag surface; the icon buttons retain their
  // normal pointer activation.
  await page.mouse.move(before.x + 3, before.y + before.height / 2);
  await page.mouse.down();
  await page.mouse.move(before.x - 80, before.y + 80, { steps: 5 });
  await page.mouse.up();

  await expect(toolbar).toHaveAttribute("data-image-toolbar-positioned", "");
  const after = await toolbar.boundingBox();
  expect(after).not.toBeNull();
  if (!after) return;
  expect(after.x).toBeLessThan(before.x - 20);
  expect(after.y).toBeGreaterThan(before.y + 20);

  await informationButton.click();
  await expect(informationDialog).toHaveJSProperty("open", true);
  await page.keyboard.press("Escape");
  await expect(informationDialog).toHaveJSProperty("open", false);

  // Option/Alt + arrows provide a keyboard equivalent to pointer movement.
  await informationButton.focus();
  const beforeKeyboard = await toolbar.boundingBox();
  await page.keyboard.press("Alt+ArrowLeft");
  const afterKeyboard = await toolbar.boundingBox();
  expect(afterKeyboard!.x).toBeLessThan(beforeKeyboard!.x - 8);

  await closeButton.click();
  await expect(dialog).toHaveJSProperty("open", false);
});

test("fits the complete image with CSS and stays scroll-free through gestures and resizing", async ({
  page,
}) => {
  const { dialog } = await openLightbox(page);
  const image = dialog.locator("[data-image-dialog-image]");
  const shell = dialog.locator("[data-image-dialog-shell]");
  const stage = dialog.locator("[data-image-dialog-stage]");

  await expectImageContained(stage);
  const imageStyles = await image.evaluate((element) => {
    const imageElement = element as HTMLImageElement;
    const style = getComputedStyle(imageElement);
    return {
      computedTransform: style.transform,
      objectFit: style.objectFit,
      objectPosition: style.objectPosition,
      touchAction: style.touchAction,
      inlineHeight: imageElement.style.height,
      inlineTransform: imageElement.style.transform,
      inlineWidth: imageElement.style.width,
    };
  });

  expect(imageStyles.objectFit).toBe("contain");
  expect(imageStyles.objectPosition).toBe("50% 50%");
  expect(imageStyles.computedTransform).toBe("none");
  expect(imageStyles.inlineTransform).toBe("");
  expect(imageStyles.inlineWidth).toBe("");
  expect(imageStyles.inlineHeight).toBe("");
  expect(imageStyles.touchAction).toBe("auto");

  const targets = await dialog
    .locator("[data-image-information], [data-image-close]")
    .evaluateAll((elements) =>
      elements.map((element) => {
        const target = element.shadowRoot?.querySelector(".touch") ?? element;
        const rect = target.getBoundingClientRect();
        return {
          bottom: rect.bottom,
          height: rect.height,
          left: rect.left,
          right: rect.right,
          top: rect.top,
          width: rect.width,
        };
      }),
    );

  expect(targets).toHaveLength(2);
  for (const target of targets) {
    expect(target.width).toBeGreaterThanOrEqual(44);
    expect(target.height).toBeGreaterThanOrEqual(44);
  }
  const [firstTarget, secondTarget] = targets;
  const overlapWidth = Math.max(
    0,
    Math.min(firstTarget.right, secondTarget.right) - Math.max(firstTarget.left, secondTarget.left),
  );
  const overlapHeight = Math.max(
    0,
    Math.min(firstTarget.bottom, secondTarget.bottom) - Math.max(firstTarget.top, secondTarget.top),
  );
  expect(overlapWidth * overlapHeight).toBeLessThanOrEqual(0.5);

  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  if (!viewport) return;

  const openScrollY = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => document.dispatchEvent(new Event("gesturestart")));
  await page.setViewportSize({
    height: viewport.width > 600 ? 560 : 480,
    width: viewport.width > 600 ? 820 : 320,
  });
  await expectImageContained(stage);
  await expect
    .poll(() =>
      dialog.evaluate((element) => {
        const shellElement = element.querySelector("[data-image-dialog-shell]");
        const stageElement = element.querySelector("[data-image-dialog-stage]");
        const scroller = element.shadowRoot?.querySelector(".scroller");
        if (
          !(shellElement instanceof HTMLElement) ||
          !(stageElement instanceof HTMLElement) ||
          !(scroller instanceof HTMLElement)
        ) {
          return null;
        }

        return {
          scrollerLeft: scroller.scrollLeft,
          scrollerTop: scroller.scrollTop,
          shellLeft: shellElement.scrollLeft,
          shellTop: shellElement.scrollTop,
          stageLeft: stageElement.scrollLeft,
          stageTop: stageElement.scrollTop,
        };
      }),
    )
    .toEqual({
      scrollerLeft: 0,
      scrollerTop: 0,
      shellLeft: 0,
      shellTop: 0,
      stageLeft: 0,
      stageTop: 0,
    });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(openScrollY);

  await page.setViewportSize(viewport);
  await page.evaluate(() => document.dispatchEvent(new Event("gestureend")));
  await expectImageContained(stage);
  await expect(shell).toHaveCSS("overflow-x", "hidden");
  await expect(shell).toHaveCSS("overflow-y", "hidden");
  await expect(stage).toHaveCSS("overflow-x", "hidden");
  await expect(stage).toHaveCSS("overflow-y", "hidden");
});

test("opens a rich-tooltip image in preview and keeps the tooltip closed afterwards", async ({
  page,
}) => {
  await page.goto("/posts/hugo-material-shortcodes", { waitUntil: "domcontentloaded" });
  const richTooltip = page.locator("#tooltip-http-shiki");
  const trigger = page.locator('[data-rich-tooltip-trigger="tooltip-http-shiki"]');
  const sourceImage = richTooltip.locator('img[alt="konachan-382339.jpg"]');
  const dialog = page.locator(DIALOG_SELECTOR);
  const expectDialogOpen = async (open: boolean) => {
    await expect
      .poll(() =>
        dialog.evaluate((element, expected) => {
          const materialDialog = element as HTMLElement & { open?: boolean };
          return element.hasAttribute("open") === expected || materialDialog.open === expected;
        }, open),
      )
      .toBe(true);
  };
  await expect(richTooltip).toHaveAttribute("data-rich-tooltip-enhanced", "true");
  await trigger.focus();
  await expectPopoverOpen(richTooltip, true);
  await expect(sourceImage).toBeVisible();
  await waitForLightboxController(dialog);
  await expect(sourceImage).toHaveAttribute("role", "button");
  await expect(sourceImage).toHaveAttribute("tabindex", "0");
  await dialog.evaluate((element) => {
    const testWindow = window as typeof window & {
      __richTooltipActivationOrder?: {
        clickObserved: boolean;
        clickTaskActive: boolean;
        clickFrameFinished: boolean;
        popoverCloseFrameFinished: boolean;
        focusInsidePopoverWhenHidden?: boolean;
        hidePopoverDuringClickTask?: boolean;
        hidePopoverBeforeClickFrameFinished?: boolean;
        pageLockedWhenHidden?: boolean;
        showModalDuringClickTask?: boolean;
        showModalBeforePopoverCloseFrameFinished?: boolean;
        transitions: Array<"hide-popover" | "show-modal">;
      };
    };
    const nativeDialog = element.shadowRoot?.querySelector("dialog");
    const richTooltip = document.querySelector("#tooltip-http-shiki");
    if (!(nativeDialog instanceof HTMLDialogElement)) {
      throw new Error("Expected the Material dialog to expose a native dialog");
    }
    if (!(richTooltip instanceof HTMLElement)) {
      throw new Error("Expected the rich tooltip surface");
    }
    const activationOrder = {
      clickObserved: false,
      clickTaskActive: false,
      clickFrameFinished: false,
      popoverCloseFrameFinished: false,
      focusInsidePopoverWhenHidden: undefined as boolean | undefined,
      hidePopoverDuringClickTask: undefined as boolean | undefined,
      hidePopoverBeforeClickFrameFinished: undefined as boolean | undefined,
      pageLockedWhenHidden: undefined as boolean | undefined,
      showModalDuringClickTask: undefined as boolean | undefined,
      showModalBeforePopoverCloseFrameFinished: undefined as boolean | undefined,
      transitions: [] as Array<"hide-popover" | "show-modal">,
    };
    const originalHidePopover = richTooltip.hidePopover.bind(richTooltip);
    const originalShowModal = nativeDialog.showModal.bind(nativeDialog);
    testWindow.__richTooltipActivationOrder = activationOrder;
    window.addEventListener(
      "click",
      () => {
        activationOrder.clickObserved = true;
        activationOrder.clickTaskActive = true;
        console.debug("Lightbox activation: click");
        window.setTimeout(() => {
          activationOrder.clickTaskActive = false;
          console.debug("Lightbox activation: click task finished");
        });
        requestAnimationFrame(() => {
          window.setTimeout(() => {
            activationOrder.clickFrameFinished = true;
          });
        });
      },
      { capture: true, once: true },
    );
    richTooltip.hidePopover = () => {
      activationOrder.hidePopoverDuringClickTask = activationOrder.clickTaskActive;
      activationOrder.hidePopoverBeforeClickFrameFinished = !activationOrder.clickFrameFinished;
      activationOrder.focusInsidePopoverWhenHidden = richTooltip.contains(document.activeElement);
      activationOrder.pageLockedWhenHidden =
        document.documentElement.classList.contains("site-image-dialog-open");
      activationOrder.transitions.push("hide-popover");
      console.debug("Lightbox activation: hide popover");
      originalHidePopover();
      console.debug("Lightbox activation: popover hidden");
      requestAnimationFrame(() => {
        window.setTimeout(() => {
          activationOrder.popoverCloseFrameFinished = true;
        });
      });
    };
    nativeDialog.showModal = () => {
      activationOrder.showModalDuringClickTask = activationOrder.clickTaskActive;
      activationOrder.showModalBeforePopoverCloseFrameFinished =
        !activationOrder.popoverCloseFrameFinished;
      activationOrder.transitions.push("show-modal");
      console.debug("Lightbox activation: show modal");
      originalShowModal();
      console.debug("Lightbox activation: modal shown");
    };
  });
  // Keep actionability checks and the trusted click together: floating layout
  // can move the image after a trial click or a separately sampled bounding box.
  await sourceImage.click();
  await expectDialogOpen(true);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (
            window as typeof window & {
              __richTooltipActivationOrder?: {
                clickObserved: boolean;
                clickTaskActive: boolean;
                clickFrameFinished: boolean;
                popoverCloseFrameFinished: boolean;
                focusInsidePopoverWhenHidden?: boolean;
                hidePopoverDuringClickTask?: boolean;
                hidePopoverBeforeClickFrameFinished?: boolean;
                pageLockedWhenHidden?: boolean;
                showModalDuringClickTask?: boolean;
                showModalBeforePopoverCloseFrameFinished?: boolean;
                transitions: Array<"hide-popover" | "show-modal">;
              };
            }
          ).__richTooltipActivationOrder,
      ),
    )
    .toEqual({
      clickObserved: true,
      clickTaskActive: false,
      clickFrameFinished: true,
      popoverCloseFrameFinished: true,
      focusInsidePopoverWhenHidden: false,
      hidePopoverDuringClickTask: false,
      hidePopoverBeforeClickFrameFinished: false,
      pageLockedWhenHidden: false,
      showModalDuringClickTask: false,
      showModalBeforePopoverCloseFrameFinished: false,
      transitions: ["hide-popover", "show-modal"],
    });
  await expectPopoverOpen(richTooltip, false);
  await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
  await dialog.locator("[data-image-close]").click();
  await expectDialogOpen(false);
  await expectPopoverOpen(richTooltip, false);
  await expect(page.locator("html")).not.toHaveClass(/site-image-dialog-open/);

  await trigger.focus();
  await expectPopoverOpen(richTooltip, true);
  await expect(sourceImage).toBeVisible();
  await sourceImage.focus();
  await expect(sourceImage).toBeFocused();
  await page.keyboard.press("Enter");
  await expectDialogOpen(true);
  await expectPopoverOpen(richTooltip, false);
  await page.keyboard.press("Escape");
  await expectDialogOpen(false);
  await expect(trigger).toBeFocused();
  await expectPopoverOpen(richTooltip, false);
});

test("closes from the toolbar without waiting for the history fallback", async ({ page }) => {
  const { dialog, nativeDialog, sourceImage } = await openLightbox(page);
  await expect
    .poll(() => page.evaluate(() => Boolean(history.state?.__siteImageDialog)))
    .toBe(true);
  await dialog.evaluate((element) => {
    const testWindow = window as typeof window & {
      __imageCloseOrder?: {
        clickDispatchActive: boolean;
        closeDuringClick: boolean;
        events: string[];
      };
    };
    const materialDialog = element as HTMLElement & {
      close(returnValue?: string): Promise<void>;
    };
    const closeButton = element.querySelector("[data-image-close]");
    const originalClose = materialDialog.close.bind(materialDialog);
    const closeOrder = {
      clickDispatchActive: false,
      closeDuringClick: false,
      events: [] as string[],
    };
    let firstCloseRecorded = false;
    testWindow.__imageCloseOrder = closeOrder;
    materialDialog.close = (returnValue?: string) => {
      // Material's open=false finalizer re-enters close(). The regression
      // boundary is the first invocation, which must precede popstate.
      if (!firstCloseRecorded) {
        firstCloseRecorded = true;
        closeOrder.closeDuringClick = closeOrder.clickDispatchActive;
        closeOrder.events.push("close");
      }
      return originalClose(returnValue);
    };
    window.addEventListener("popstate", () => closeOrder.events.push("popstate"), { once: true });
    closeButton?.addEventListener(
      "click",
      () => {
        closeOrder.clickDispatchActive = true;
        closeOrder.events.push("click");
      },
      { capture: true, once: true },
    );
    closeButton?.addEventListener(
      "click",
      () => {
        closeOrder.clickDispatchActive = false;
      },
      { once: true },
    );
  });
  await dialog.locator("[data-image-close]").click();
  await expect(dialog).toHaveJSProperty("open", false);
  await expect(nativeDialog).toBeHidden();
  await expect(sourceImage).not.toBeFocused();
  await expect
    .poll(() => sourceImage.evaluate((image) => image.matches(":focus-visible")))
    .toBe(false);
  const closeOrder = await page.evaluate(() => {
    return (
      window as typeof window & {
        __imageCloseOrder?: {
          clickDispatchActive: boolean;
          closeDuringClick: boolean;
          events: string[];
        };
      }
    ).__imageCloseOrder;
  });
  expect(closeOrder).toEqual({
    clickDispatchActive: false,
    closeDuringClick: true,
    events: ["click", "close", "popstate"],
  });
});

test("supports gallery arrows and touch swipe while taps control the toolbar", async ({ page }) => {
  test.skip(
    await page.evaluate(() => matchMedia("(hover: none) and (pointer: coarse)").matches),
    "Arrow controls are desktop-only; mobile swipes have their own regression tests",
  );
  await page.locator(".site-motion-trigger").click();
  const { dialog, nativeDialog } = await openLightbox(page);
  const image = dialog.locator("[data-image-dialog-image]");
  const stage = dialog.locator("[data-image-dialog-stage]");
  const status = dialog.locator("[data-image-status]");
  const toolbar = dialog.locator("[data-image-dialog-toolbar]");
  const informationButton = toolbar.locator("[data-image-information]");

  await expect(toolbar).toHaveCSS("border-radius", "16px");
  await expect
    .poll(() => toolbar.evaluate((element) => getComputedStyle(element).transitionProperty))
    .toContain("border-radius");

  const rail = stage.locator("[data-image-dialog-rail]");
  const outgoing = rail.locator(".site-image-dialog-image--outgoing");
  await dialog.getByRole("button", { name: "Image suivante" }).click();
  await expect(status).toHaveText("Image 2 sur 2 : konachan-382339.jpg");
  await expect(nativeDialog).toHaveAccessibleName("Aperçu de l’image : konachan-382339.jpg");
  await expect(rail).toHaveCSS("animation-name", "site-image-dialog-slide-next");
  await expect(rail).toHaveCSS("animation-duration", "0.65s");
  await expect(outgoing).toHaveAttribute("aria-hidden", "true");
  const frames = await rail.evaluate((element) => {
    const incoming = element.querySelector<HTMLElement>("[data-image-dialog-image]")!;
    const leaving = element.querySelector<HTMLElement>(".site-image-dialog-image--outgoing")!;
    const motion = element.getAnimations()[0].effect as KeyframeEffect;
    return {
      trackWidth: element.clientWidth,
      gap: incoming.offsetLeft - leaving.offsetLeft,
      childOpacity: [getComputedStyle(incoming).opacity, getComputedStyle(leaving).opacity],
      railUsesOnlyTransform: motion
        .getKeyframes()
        .every((frame) => frame.transform && !frame.opacity),
    };
  });
  expect(frames).toEqual({
    trackWidth: frames.trackWidth,
    gap: frames.trackWidth + 40,
    childOpacity: ["1", "1"],
    railUsesOnlyTransform: true,
  });
  await expect(outgoing).toHaveCount(0);

  await rail.evaluate((element) => {
    const observer = new MutationObserver(() => {
      if (element.getAttribute("data-direction") !== "previous") return;
      for (const direction of ["previous", "next"]) {
        element.dispatchEvent(
          new AnimationEvent("animationend", {
            animationName: `site-image-dialog-slide-${direction}`,
            bubbles: true,
          }),
        );
      }
      element.setAttribute(
        "data-test-early-end-ignored",
        String(
          element.getAttribute("data-direction") === "previous" &&
            Boolean(element.querySelector(".site-image-dialog-image--outgoing")),
        ),
      );
      observer.disconnect();
    });
    observer.observe(element, { attributeFilter: ["data-direction"] });
  });
  await dialog.getByRole("button", { name: "Image précédente" }).click();
  await expect(status).toHaveText("Image 1 sur 2 : konachan-382339.jpg");
  await expect(rail).toHaveAttribute("data-test-early-end-ignored", "true");
  await swipe(stage, "left");
  await expect(status).toHaveText("Image 2 sur 2 : konachan-382339.jpg");
  await swipe(stage, "right");
  await expect(status).toHaveText("Image 1 sur 2 : konachan-382339.jpg");

  await tap(stage, 51);
  await expect(toolbar).toHaveClass(/is-hidden/);
  await expect(toolbar).toHaveAttribute("aria-hidden", "true");
  await expect(toolbar).toHaveAttribute("inert", "");
  await expect
    .poll(() =>
      toolbar.evaluate((element) => {
        const style = getComputedStyle(element);
        return Math.abs(Number.parseFloat(style.borderRadius) * 2 - element.clientHeight) < 0.5;
      }),
    )
    .toBe(true);

  await page.keyboard.press("Tab");
  await expect(toolbar).not.toHaveClass(/is-hidden/);
  await expect(toolbar).not.toHaveAttribute("aria-hidden");
  await expect(toolbar).not.toHaveAttribute("inert");
  await expect(toolbar).toHaveCSS("border-radius", "16px");
  await expectFocusWithin(informationButton);

  await page.waitForTimeout(320);
  await tap(stage, 52);
  await expect(toolbar).toHaveClass(/is-hidden/);
  await page.waitForTimeout(320);
  await tap(stage, 53);
  await expect(toolbar).not.toHaveClass(/is-hidden/);
  await expect(toolbar).not.toHaveAttribute("aria-hidden");
  await expect(toolbar).not.toHaveAttribute("inert");

  await page.waitForTimeout(320);
  await tap(stage, 54);
  await tap(stage, 55);
  await expect(toolbar).not.toHaveClass(/is-hidden/);
  await expect(toolbar).not.toHaveAttribute("aria-hidden");
  await expect(toolbar).not.toHaveAttribute("inert");
  await expect(image).toHaveCSS("transform", "none");
});

test("keeps rapid gallery navigation ordered while images decode", async ({ page }) => {
  await page.locator(".site-motion-trigger").click();
  const { dialog } = await openLightbox(page);
  const status = dialog.locator("[data-image-status]");

  await page.evaluate(() => {
    const source = document.querySelectorAll<HTMLImageElement>(
      ".site-prose img[data-image-dialog]",
    );
    const third = source[1].cloneNode() as HTMLImageElement;
    const url = new URL(source[1].src);
    url.searchParams.set("gallery-test", "third");
    third.removeAttribute("srcset");
    third.src = url.href;
    third.alt = "Troisième image";
    source[1].after(third);
  });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveJSProperty("open", false);
  await page.locator(SOURCE_IMAGE_SELECTOR).first().click();
  await expect(status).toHaveText(/^Image 1 sur 3/);

  await page.evaluate(() => {
    const NativeImage = window.Image;
    let firstRequest = true;
    const galleryWindow = window as Window & { releaseGalleryTestDecode?: () => void };
    const source = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
    window.Image = function DelayedGalleryImage() {
      const image = new NativeImage();
      if (!source?.set || !firstRequest) return image;
      firstRequest = false;
      Object.defineProperty(image, "src", {
        configurable: true,
        get: () => source.get?.call(image),
        set: (value: string) => {
          galleryWindow.releaseGalleryTestDecode = () => source.set?.call(image, value);
        },
      });
      // A new image without a source reports complete; don't let the probe
      // settle before we explicitly provide the deferred source.
      Object.defineProperty(image, "complete", {
        configurable: true,
        get: () => false,
      });
      return image;
    } as unknown as typeof Image;
  });

  await page.keyboard.press("ArrowRight");
  await expect.poll(() => page.evaluate(() => "releaseGalleryTestDecode" in window)).toBe(true);
  await page.keyboard.press("ArrowRight");
  await expect(status).toHaveText("Image 3 sur 3 : Troisième image");
  await expect(dialog.locator("[data-image-thumbnail][aria-current=true]")).toHaveAttribute(
    "data-image-thumbnail",
    "2",
  );
  await page.evaluate(() => {
    const release = (window as Window & { releaseGalleryTestDecode?: () => void })
      .releaseGalleryTestDecode;
    if (!release) throw new Error("Missing delayed gallery request");
    release();
  });
  await expect(dialog.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);
  await expect(status).toHaveText("Image 3 sur 3 : Troisième image");
});

test("does not commit a decoded gallery image after closing starts", async ({ page }) => {
  await page.locator(".site-motion-trigger").click();
  const { dialog, sourceImage } = await openLightbox(page);

  await page.evaluate(() => {
    const NativeImage = window.Image;
    window.Image = function DelayedImage() {
      const image = new NativeImage();
      const srcDescriptor = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
      if (!srcDescriptor?.get || !srcDescriptor.set) return image;
      Object.defineProperty(image, "src", {
        configurable: true,
        get: () => srcDescriptor.get?.call(image),
        set: (value: string) => {
          window.setTimeout(() => srcDescriptor.set?.call(image, value), 300);
        },
      });
      return image;
    } as unknown as typeof Image;
  });

  await page.keyboard.press("ArrowRight");
  await dialog.locator("[data-image-close]").click();
  await expect(dialog).toHaveJSProperty("open", false);
  await page.waitForTimeout(380);
  await expect(dialog.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);
  await expect
    .poll(() =>
      dialog.locator("[data-image-dialog-image]").evaluate((element) => ({
        opacity: (element as HTMLElement).style.opacity,
        transform: (element as HTMLElement).style.transform,
      })),
    )
    .toEqual({ opacity: "", transform: "" });
  await expect(sourceImage).not.toBeFocused();
});
