import sharp from "sharp";
import type { Locator } from "@playwright/test";
import {
  expect,
  test,
  DIALOG_SELECTOR,
  SOURCE_IMAGE_SELECTOR,
  waitForLightboxController,
  expectFocusWithin,
  openLightbox,
  mouseDrag,
  trackpadWheel,
} from "./image-preview-fixture";

async function slowDialogAnimationsForSampling(dialog: Locator) {
  // Under CI load, Linux WebKit can leave only one RAF sample inside a
  // 75–180ms animation. Stretch time, retaining the real keyframes,
  // easing and geometry assertions rather than depending on the runner's FPS.
  await dialog.evaluate((element) => {
    type Animations = Record<
      string,
      [Keyframe[] | PropertyIndexedKeyframes, KeyframeAnimationOptions][]
    >;
    const modal = element as HTMLElement & {
      getOpenAnimation(): Animations;
      getCloseAnimation(): Animations;
    };
    for (const name of ["getOpenAnimation", "getCloseAnimation"] as const) {
      const original = modal[name].bind(modal);
      modal[name] = () =>
        Object.fromEntries(
          Object.entries(original()).map(([part, animations]) => [
            part,
            animations.map(([keyframes, options]) => [
              keyframes,
              {
                ...options,
                duration:
                  typeof options.duration === "number" ? options.duration * 8 : options.duration,
                delay: (options.delay ?? 0) * 8,
              },
            ]),
          ]),
        );
    }
  });
}

for (const motion of [false, true]) {
  test(`opens after native zoom without panning to the close button (motion: ${motion})`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Real viewport scaling uses Chromium CDP");
    if (motion) await page.locator(".site-motion-trigger").click();
    const dialog = page.locator(DIALOG_SELECTOR);
    const source = page.locator(SOURCE_IMAGE_SELECTOR).first();
    await waitForLightboxController(dialog);
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
    const viewport = () =>
      page.evaluate(() => ({
        left: visualViewport!.offsetLeft,
        top: visualViewport!.offsetTop,
        scale: visualViewport!.scale,
      }));
    const before = await viewport();
    // Coordinate-independent activation preserves the zoomed viewport's origin.
    await source.dispatchEvent("click");
    await expect(dialog).toHaveJSProperty("open", true);
    await expectFocusWithin(dialog.locator("[data-image-close]"));
    await expect.poll(viewport).toEqual(before);
    await expect(dialog.locator("[data-image-initial-focus]")).toHaveCount(0);
    const controlsInView = await dialog
      .locator("[data-image-dialog-toolbar]")
      .evaluate((element) => {
        const box = element.getBoundingClientRect();
        const view = visualViewport!;
        return (
          box.left >= view.offsetLeft &&
          box.right <= view.offsetLeft + view.width &&
          box.top >= view.offsetTop &&
          box.bottom <= view.offsetTop + view.height
        );
      });
    expect(controlsInView).toBe(false);
    const currentImage = await dialog.locator("[data-image-dialog-image]").getAttribute("src");
    const initialPan = await dialog
      .locator("[data-image-dialog-stage]")
      .evaluate((element) => element.scrollLeft);
    await session.send("Input.synthesizeScrollGesture", {
      x: 100,
      y: 120,
      xDistance: -64,
      yDistance: -48,
      gestureSourceType: "touch",
    });
    await expect
      .poll(() =>
        dialog
          .locator("[data-image-dialog-stage]")
          .evaluate(
            (element, initialScrollLeft: number) =>
              element.scrollLeft > initialScrollLeft ||
              (element.querySelector("img")?.getBoundingClientRect().left ?? 0) < 0,
            initialPan,
          ),
      )
      .toBe(true);
    await expect(dialog.locator("[data-image-dialog-image]")).toHaveAttribute("src", currentImage!);
    await expect(dialog.locator("[data-image-dialog-image]")).not.toHaveAttribute(
      "style",
      /translate3d/,
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveJSProperty("open", false);
    expect((await viewport()).scale).toBe(2);
    await session.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
    await session.detach();
  });
}

test("pans magnified images with the mouse and restores dismissal after an imperfect dezoom", async ({
  page,
}) => {
  const { dialog, nativeDialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const image = dialog.locator("[data-image-dialog-image]");
  const status = await dialog.locator("[data-image-status]").textContent();
  const fitted = (await image.boundingBox())!;
  // Controlled viewport geometry exercises the same pan bounds on both engines.
  await page.evaluate(() => {
    Object.defineProperties(visualViewport, {
      scale: { configurable: true, value: 2 },
      width: { configurable: true, value: innerWidth / 2 },
      height: { configurable: true, value: innerHeight / 2 },
    });
    visualViewport!.dispatchEvent(new Event("resize"));
  });
  await expect(stage).toHaveAttribute("data-browser-zoomed", "");
  const magnified = (await image.boundingBox())!;
  expect(magnified.width).toBeCloseTo(fitted.width, 0);
  expect(magnified.height).toBeCloseTo(fitted.height, 0);
  const initialLeft = await stage.evaluate((element) => element.scrollLeft);
  await stage.dispatchEvent("pointerdown", {
    pointerId: 51,
    pointerType: "mouse",
    button: 0,
    clientX: 160,
    clientY: 180,
  });
  await stage.dispatchEvent("pointermove", {
    pointerId: 51,
    pointerType: "mouse",
    buttons: 1,
    clientX: 80,
    clientY: 140,
  });
  await expect(stage).toHaveCSS("cursor", "grabbing");
  await expect
    .poll(() => stage.evaluate((element) => element.scrollLeft))
    .toBeCloseTo(initialLeft + 160, 0);
  expect((await image.boundingBox())!.x).toBeCloseTo(magnified.x - 80, 0);
  await expect(image).not.toHaveAttribute("style", /translate3d/);
  await stage.dispatchEvent("pointerup", {
    pointerId: 51,
    pointerType: "mouse",
    button: 0,
    clientX: 80,
    clientY: 140,
  });
  await expect(dialog.locator("[data-image-status]")).toHaveText(status!);
  await expect(nativeDialog).toBeVisible();
  expect(await trackpadWheel(stage, 100, 50)).toBe(false);
  await page.evaluate(() => {
    Object.defineProperty(visualViewport, "scale", { configurable: true, value: 1.025 });
    visualViewport!.dispatchEvent(new Event("resize"));
  });
  await expect(stage).not.toHaveAttribute("data-browser-zoomed");
  await expect(image).not.toHaveAttribute("style", /translate3d/);
  await expect(stage).toHaveCSS("cursor", "grab");
  await page.waitForTimeout(260);
  await mouseDrag(page, stage, 0, 160);
  await expect(nativeDialog).toBeHidden();
});

test("provides an independent photo zoom slider and buttons on desktop", async ({ page }) => {
  test.skip(
    !(await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)),
    "Desktop zoom controls",
  );
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const image = stage.locator("[data-image-dialog-image]");
  const source = await image.getAttribute("src");
  const box = await stage.boundingBox();
  const plus = dialog.getByRole("button", { name: "Zoom avant" });
  const minus = dialog.getByRole("button", { name: "Zoom arrière" });
  const slider = dialog.getByRole("slider", { name: "Zoom de la photo" });
  await expect(minus).toBeDisabled();
  await plus.click();
  await expect(stage).toHaveAttribute("data-photo-zoomed", "");
  await expect(slider).toHaveAttribute("aria-valuetext", "150 %");
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "800 %");
  await expect(plus).toBeDisabled();
  await mouseDrag(page, stage, -70, 0);
  await expect(image).toHaveAttribute("src", source!);
  await expect(dialog.locator("[data-image-status]")).toHaveText(/^Image 1 sur 2/);
  expect(await stage.boundingBox()).toEqual(box);
  await slider.press("Home");
  await expect(image).toHaveCSS("transform", "none");
  await expect(stage).not.toHaveAttribute("data-photo-zoomed");
  await expect(minus).toBeDisabled();
});

test("zooms only the photo with a desktop trackpad wheel gesture", async ({
  page,
  browserName,
}) => {
  test.skip(
    !(await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)),
    "Desktop trackpad",
  );
  const { dialog, sourceImage } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const image = stage.locator("[data-image-dialog-image]");
  const toolbar = dialog.locator("[data-image-dialog-toolbar]");
  const slider = dialog.getByRole("slider", { name: "Zoom de la photo" });
  const source = await image.getAttribute("src");
  const frame = (await stage.boundingBox())!;
  const toolbarBox = await toolbar.boundingBox();
  const background = await sourceImage.boundingBox();
  const viewport = () =>
    page.evaluate(() => [devicePixelRatio, visualViewport!.scale, scrollX, scrollY]);
  const initialViewport = await viewport();
  const nearCenter = { x: frame.x + frame.width / 2 + 35, y: frame.y + frame.height / 2 };
  const zoom = (deltaY: number) =>
    image.evaluate(
      (element, init) => {
        const event = new WheelEvent("wheel", {
          ...init,
          bubbles: true,
          cancelable: true,
          ctrlKey: true,
        });
        element.dispatchEvent(event);
        return event.defaultPrevented;
      },
      { deltaY, clientX: nearCenter.x, clientY: nearCenter.y },
    );

  expect(await trackpadWheel(stage, 0, -50)).toBe(false);
  await expect(slider).toHaveAttribute("aria-valuetext", "100 %");
  // Exercise trusted mouse input in addition to the precise pinch delta sequence.
  if (browserName !== "webkit") {
    await page.mouse.move(nearCenter.x, nearCenter.y);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -70);
    await page.keyboard.up("Control");
    await expect(stage).toHaveAttribute("data-photo-zoomed", "");
  }
  expect(await zoom(-100)).toBe(true);
  expect(await zoom(-100)).toBe(true);
  expect(await zoom(-100)).toBe(true);
  await expect(slider).toHaveAttribute("aria-valuetext", "800 %");
  expect(
    await image.evaluate(
      (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
    ),
  ).toBeLessThan(0);
  expect(await viewport()).toEqual(initialViewport);
  expect(await stage.boundingBox()).toEqual(frame);
  expect(await toolbar.boundingBox()).toEqual(toolbarBox);
  expect(await sourceImage.boundingBox()).toEqual(background);
  await expect(image).toHaveAttribute("src", source!);
  await expect(dialog.locator("[data-image-status]")).toHaveText(/^Image 1 sur 2/);

  for (let i = 0; i < 3; i++) expect(await zoom(100)).toBe(true);
  await expect(stage).not.toHaveAttribute("data-photo-zoomed");
  await expect(image).toHaveCSS("transform", "none");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveJSProperty("open", false);
  expect(await trackpadWheel(sourceImage, 0, -50, true)).toBe(false);
});

test("pans the zoomed photo with unmodified desktop trackpad scrolling", async ({ page }) => {
  test.skip(
    !(await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)),
    "Desktop trackpad panning",
  );
  const { dialog, sourceImage } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const image = stage.locator("[data-image-dialog-image]");
  const slider = dialog.getByRole("slider", { name: "Zoom de la photo" });
  const source = await image.getAttribute("src");
  const frame = (await stage.boundingBox())!;
  const center = { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 };
  const pageBox = await sourceImage.boundingBox();
  const translation = () =>
    image.evaluate((element) => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
      return [matrix.m41, matrix.m42];
    });
  const pointer = { pointerId: 88, pointerType: "mouse", clientX: center.x, clientY: center.y };
  await expect(stage).toHaveCSS("cursor", "grab");
  await stage.dispatchEvent("pointerdown", { ...pointer, button: 0, buttons: 1 });
  await expect(stage).toHaveCSS("cursor", "grabbing");
  await stage.dispatchEvent("pointercancel", pointer);
  await expect(stage).toHaveCSS("cursor", "grab");
  expect(await trackpadWheel(stage, 50, 30)).toBe(false);
  await expect(image).toHaveCSS("transform", "none");

  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "800 %");
  await page.mouse.move(center.x, center.y);
  await page.mouse.wheel(50, 30);
  await expect.poll(translation).toEqual([-50, -30]);
  expect(await trackpadWheel(stage, -10, -5)).toBe(true);
  await expect.poll(translation).toEqual([-40, -25]);

  // A fling at the crop boundary must not keep moving the photo or change image.
  await trackpadWheel(stage, 100000, 100000);
  await expect.poll(async () => (await translation())[0]).toBeLessThan(-100);
  const limit = await translation();
  await stage.evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        element.dispatchEvent(
          new WheelEvent("wheel", { deltaX: 10000, deltaY: 10000, cancelable: true }),
        );
        requestAnimationFrame(() => resolve());
      }),
  );
  expect(await translation()).toEqual(limit);
  await expect(slider).toHaveAttribute("aria-valuetext", "800 %");
  await expect(image).toHaveAttribute("src", source!);
  await expect(dialog.locator("[data-image-status]")).toHaveText(/^Image 1 sur 2/);
  expect(await stage.boundingBox()).toEqual(frame);
  expect(await sourceImage.boundingBox()).toEqual(pageBox);
  await page.mouse.down();
  await expect(stage).toHaveCSS("cursor", "grabbing");
  await page.mouse.up();
  await expect(stage).toHaveCSS("cursor", "grab");
  await stage.dispatchEvent("pointerdown", { ...pointer, button: 0, buttons: 1 });
  await expect(stage).toHaveCSS("cursor", "grabbing");
  await stage.dispatchEvent("lostpointercapture", pointer);
  await expect(stage).toHaveCSS("cursor", "grab");
  await slider.press("Home");
  await expect(image).toHaveCSS("transform", "none");
});

test("handles desktop Safari gesture scales without also processing wheel deltas", async ({
  page,
}) => {
  test.skip(
    !(await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)),
    "Desktop gesture",
  );
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const image = stage.locator("[data-image-dialog-image]");
  const slider = dialog.getByRole("slider", { name: "Zoom de la photo" });
  const gesture = (type: string, scale = 1) =>
    image.evaluate(
      (element, init) => {
        const box = element.getBoundingClientRect();
        const event = Object.assign(new Event(init.type, { bubbles: true, cancelable: true }), {
          scale: init.scale,
          clientX: box.x + box.width / 2,
          clientY: box.y + box.height / 2,
        });
        element.dispatchEvent(event);
        return event.defaultPrevented;
      },
      { type, scale },
    );

  expect(await gesture("gesturestart")).toBe(true);
  expect(await gesture("gesturechange", 1.5)).toBe(true);
  expect(await trackpadWheel(stage, 0, -60, true)).toBe(true);
  await expect(slider).toHaveAttribute("aria-valuetext", "150 %");
  expect(await gesture("gesturechange", 2)).toBe(true);
  await expect(slider).toHaveAttribute("aria-valuetext", "200 %");
  expect(await gesture("gestureend")).toBe(true);
  expect(await gesture("gesturestart")).toBe(true);
  expect(await gesture("gesturechange", 0.5)).toBe(true);
  expect(await gesture("gestureend")).toBe(true);
  await expect(image).toHaveCSS("transform", "none");
  await expect(slider).toHaveAttribute("aria-valuetext", "100 %");
});

test("preserves the zoom crop during a transient invalid viewport and restores the fitted photo", async ({
  page,
}) => {
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const image = dialog.locator("[data-image-dialog-image]");
  const original = (await image.boundingBox())!;
  const source = await image.getAttribute("src");
  const viewport = (scale: number, offset: number) =>
    page.evaluate(
      ({ scale, offset }) => {
        Object.defineProperties(visualViewport, {
          scale: { configurable: true, value: scale },
          width: { configurable: true, value: innerWidth / scale },
          height: { configurable: true, value: innerHeight / scale },
          offsetLeft: { configurable: true, value: offset },
        });
        visualViewport!.dispatchEvent(new Event("resize"));
      },
      { scale, offset },
    );

  await viewport(2, 0);
  await expect(stage).toHaveAttribute("data-browser-zoomed", "");
  const crop = (await stage.boundingBox())!;
  expect(crop.width).toBeGreaterThan(100);
  await viewport(1.2, 100000);
  expect((await stage.boundingBox())!.width).toBeCloseTo(crop.width, 0);
  await expect(image).toHaveAttribute("src", source!);
  await expect(image).toBeVisible();

  await viewport(1, 0);
  await expect(stage).not.toHaveAttribute("data-browser-zoomed");
  const restored = (await image.boundingBox())!;
  expect(restored.width).toBeCloseTo(original.width, 0);
  expect(restored.x).toBeCloseTo(original.x, 0);
  await expect(image).toHaveAttribute("src", source!);
});

test("uses image displacement for dismissal opacity regardless of the grab position", async ({
  page,
}) => {
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const box = (await stage.boundingBox())!;
  const opacities: number[] = [];
  for (const start of [0.25, 0.75]) {
    for (const direction of [-1, 1]) {
      const x = box.x + box.width / 2;
      const y = box.y + box.height * start;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + direction * 60, { steps: 5 });
      opacities.push(
        await dialog.evaluate((element) =>
          Number(getComputedStyle(element.shadowRoot!.querySelector(".scrim")!).opacity),
        ),
      );
      await page.mouse.move(x, y, { steps: 5 });
      await page.mouse.up();
    }
  }
  expect(opacities[0]).toBeLessThan(0.82);
  for (const value of opacities) expect(value).toBeCloseTo(opacities[0], 4);
  await expect(dialog).toHaveJSProperty("open", true);
  await stage.dispatchEvent("pointerdown", {
    pointerId: 71,
    pointerType: "mouse",
    button: 0,
    clientX: box.x + box.width / 2,
    clientY: box.y + box.height / 2,
  });
  await stage.dispatchEvent("pointermove", {
    pointerId: 71,
    pointerType: "mouse",
    buttons: 1,
    clientX: box.x + box.width / 2,
    clientY: box.y + box.height * 1.6,
  });
  await expect(stage.locator("[data-image-dialog-image]")).toHaveCSS("opacity", "0");
  await expect(dialog.locator(".scrim")).toHaveCSS("opacity", "0");
  await stage.dispatchEvent("pointerup", {
    pointerId: 71,
    pointerType: "mouse",
    button: 0,
    clientX: box.x + box.width / 2,
    clientY: box.y + box.height * 1.6,
  });
  await expect(dialog).toHaveJSProperty("open", false);
});

test("changes photo and backdrop opacity evenly during a vertical swipe", async ({ page }) => {
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  await expect(stage.locator("[data-image-dialog-image]")).toHaveCSS("opacity", "1");
  await expect(dialog.locator(".scrim")).toHaveCSS("opacity", "0.82");
  const box = (await stage.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  for (const direction of [-1, 1]) {
    const samples = await stage.evaluate(
      (element, { x, y, direction }) => {
        const dialog = element.closest("md-dialog")!;
        const photo = element.querySelector("[data-image-dialog-image]")!;
        const backdrop = dialog.shadowRoot!.querySelector(".scrim")!;
        const pointer = (kind: string, offset: number) => {
          element.dispatchEvent(
            new PointerEvent(`pointer${kind}`, {
              bubbles: true,
              pointerId: 76,
              pointerType: "mouse",
              clientX: x,
              clientY: y + direction * offset,
              button: 0,
              buttons: kind === "up" ? 0 : 1,
            }),
          );
        };
        pointer("down", 0);
        const samples = [16, 32, 48, 64].map((offset) => {
          pointer("move", offset);
          return [photo, backdrop].map((target) => Number(getComputedStyle(target).opacity));
        });
        pointer("move", 0);
        pointer("up", 0);
        return samples;
      },
      { x, y, direction },
    );
    for (const [photo, backdrop] of samples) {
      expect(backdrop / 0.82).toBeCloseTo(photo, 4);
    }
    for (const index of [0, 1]) {
      const steps = samples.slice(1).map((current, i) => samples[i][index] - current[index]);
      expect(steps[0]).toBeGreaterThan(0.008);
      for (const step of steps) expect(step).toBeCloseTo(steps[0], 4);
    }
  }
  await expect(dialog).toHaveJSProperty("open", true);
});

test("keeps the same fade rate from the top, center and bottom in either direction", async ({
  page,
}) => {
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  await expect(dialog.locator(".scrim")).toHaveCSS("opacity", "0.82");
  const samples = await stage.evaluate((element) => {
    const { left, width, top, height, bottom } = element.getBoundingClientRect();
    const photo = element.querySelector("[data-image-dialog-image]")!;
    const scrim = element.closest("md-dialog")!.shadowRoot!.querySelector(".scrim")!;
    return [
      { start: top + height / 2, direction: 1 },
      { start: top + 55, direction: 1 },
      { start: top + 55, direction: -1 },
      { start: top + height / 2, direction: -1 },
      { start: bottom - 55, direction: 1 },
      { start: bottom - 55, direction: -1 },
    ].map(({ start, direction }, index) => {
      const pointer = (kind: string, offset: number) =>
        element.dispatchEvent(
          new PointerEvent(`pointer${kind}`, {
            bubbles: true,
            pointerId: 90 + index,
            pointerType: "mouse",
            clientX: left + width / 2,
            clientY: start + direction * offset,
            button: 0,
            buttons: kind === "up" ? 0 : 1,
          }),
        );
      pointer("down", 0);
      const values = [24, 36, 48].map((delta) => {
        pointer("move", delta);
        return [photo, scrim].map((node) => Number(getComputedStyle(node).opacity));
      });
      pointer("move", 0);
      pointer("up", 0);
      return values;
    });
  });
  for (const sample of samples) {
    expect(sample).toEqual(samples[0]);
    for (const [opacity, backdrop] of sample) {
      expect(opacity).toBeGreaterThan(0.7);
      expect(backdrop / 0.82).toBeCloseTo(opacity, 4);
    }
  }
  await expect(dialog).toHaveJSProperty("open", true);
});

for (const direction of [-1, 1]) {
  test(`finishes dismissal on lost capture at the edge without speeding up (${direction})`, async ({
    page,
  }) => {
    const { dialog } = await openLightbox(page);
    const stage = dialog.locator("[data-image-dialog-stage]");
    const image = stage.locator("[data-image-dialog-image]");
    const box = (await stage.boundingBox())!;
    const x = box.x + box.width / 2;
    const edge = direction < 0 ? box.y : box.y + box.height;
    const start = edge - direction * 112;
    const pointer = { pointerId: 77, pointerType: "mouse", button: 0, clientX: x };
    await stage.dispatchEvent("pointerdown", { ...pointer, clientY: start, buttons: 1 });
    await stage.dispatchEvent("pointermove", {
      ...pointer,
      clientY: edge - direction * 42,
      buttons: 1,
    });
    const inProgress = await image.evaluate((element) => Number(getComputedStyle(element).opacity));
    const fadeDistance = Math.max(84, box.height / 2 - 5);
    expect(inProgress).toBeCloseTo(1 - 70 / fadeDistance, 4);
    await stage.dispatchEvent("pointermove", {
      ...pointer,
      clientY: edge - direction * 2,
      buttons: 1,
    });
    const atEdge = Math.max(0, 1 - 110 / fadeDistance);
    expect(
      await image.evaluate((element) => Number(getComputedStyle(element).opacity)),
    ).toBeCloseTo(atEdge, 4);
    expect(
      await dialog
        .locator(".scrim")
        .evaluate((element) => Number(getComputedStyle(element).opacity)),
    ).toBeCloseTo(atEdge * 0.82, 4);
    await expect(dialog).toHaveJSProperty("open", true);
    await stage.dispatchEvent("lostpointercapture", { ...pointer, clientY: edge - direction * 2 });
    await expect(dialog).toHaveJSProperty("open", false);
  });
}

test("recovers dismissal from a native gesture with no gestureend at resting zoom", async ({
  page,
}) => {
  const { dialog, nativeDialog } = await openLightbox(page);
  await page.evaluate(() => document.dispatchEvent(new Event("gesturestart")));
  await mouseDrag(page, dialog.locator("[data-image-dialog-stage]"), 0, 160);
  await expect(nativeDialog).toBeHidden();
});

test("dims consent and scroll-to-top beneath the image scrim", async ({ page }) => {
  const { dialog } = await openLightbox(page);
  // Render the real page controls at the viewport edge, outside the image.
  // Solid patches let pixels verify painting order across shadow/top layers.
  await page.evaluate(() => {
    const host = document.querySelector("site-cookie-consent-banner")!;
    const template = host.querySelector<HTMLTemplateElement>('[data-cookie-template="privacy"]')!;
    host.append(template.content.cloneNode(true));
    const controls = [
      document.querySelector<HTMLElement>("[data-scroll-top]")!,
      host.querySelector<HTMLElement>(".cookie-consent--privacy")!,
    ];
    controls.forEach((element, index) => {
      element.hidden = false;
      element.setAttribute(
        "style",
        `display:block!important; position:fixed!important; left:0!important; top:${100 + index * 30}px!important; right:auto!important; bottom:auto!important; width:8px!important; height:8px!important; min-width:0!important; margin:0!important; transform:none!important; animation:none!important; padding:0!important; border:0!important; border-radius:0!important; background:rgb(255,0,255)!important; opacity:1!important; overflow:hidden!important`,
      );
      Array.from(element.children).forEach(
        (child) => ((child as HTMLElement).style.visibility = "hidden"),
      );
    });
  });
  await expect
    .poll(() =>
      dialog.locator(".scrim").evaluate((element) => Number(getComputedStyle(element).opacity)),
    )
    .toBeCloseTo(0.82, 2);
  const screenshot = await page.screenshot({ scale: "css" });
  for (const top of [102, 132]) {
    const pixel = await sharp(screenshot)
      .extract({ left: 2, top, width: 1, height: 1 })
      .removeAlpha()
      .raw()
      .toBuffer();
    // Magenta behind an 82% black scrim becomes approximately (46, 0, 46).
    expect(pixel[0]).toBeGreaterThan(35);
    expect(pixel[0]).toBeLessThan(60);
    expect(pixel[1]).toBeLessThan(5);
    expect(pixel[2]).toBeGreaterThan(35);
    expect(pixel[2]).toBeLessThan(60);
  }
});

for (const direction of [-1, 1]) {
  test(`keeps dismissal fading after pointer release in direction ${direction} with motion enabled`, async ({
    page,
  }) => {
    await page.locator(".site-motion-trigger").click();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "on");
    const { dialog, nativeDialog } = await openLightbox(page);
    await slowDialogAnimationsForSampling(dialog);
    const stage = dialog.locator("[data-image-dialog-stage]");
    await expect(dialog).toHaveJSProperty("quick", false);
    await expect
      .poll(() =>
        dialog.locator(".scrim").evaluate((element) => Number(getComputedStyle(element).opacity)),
      )
      .toBeCloseTo(0.82, 2);
    const box = (await stage.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + direction * box.height * 0.35, { steps: 8 });
    await dialog.evaluate((element) => {
      const native = element.shadowRoot!.querySelector("dialog")!;
      const scrim = element.shadowRoot!.querySelector(".scrim")!;
      const image = element.querySelector<HTMLElement>("[data-image-dialog-image]")!;
      const stage = element.querySelector("[data-image-dialog-stage]")!;
      const sample = () => ({
        opacity: Number(getComputedStyle(scrim).opacity),
        y: new DOMMatrixReadOnly(getComputedStyle(image).transform).m42,
      });
      const result = {
        baseline: sample(),
        frames: [] as ReturnType<typeof sample>[],
        lostCapture: false,
      };
      (window as typeof window & { dismissalFrames?: typeof result }).dismissalFrames = result;
      stage.addEventListener(
        "lostpointercapture",
        () => {
          result.lostCapture = true;
        },
        { once: true },
      );
      const frame = () => {
        if (!native.open) return;
        result.frames.push(sample());
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    await page.mouse.up();
    await expect(nativeDialog).toBeHidden();
    const result = await page.evaluate(
      () =>
        (
          window as typeof window & {
            dismissalFrames: {
              baseline: { opacity: number; y: number };
              frames: { opacity: number; y: number }[];
              lostCapture: boolean;
            };
          }
        ).dismissalFrames,
    );
    expect(result.lostCapture).toBe(true);
    expect(result.frames.length).toBeGreaterThan(1);
    let previous = result.baseline.opacity;
    for (const frame of result.frames) {
      expect(frame.opacity).toBeLessThanOrEqual(previous + 0.01);
      expect(frame.y * direction).toBeGreaterThanOrEqual(result.baseline.y * direction - 1);
      previous = frame.opacity;
    }
    await expect(page.locator("html")).not.toHaveClass(/site-image-dialog-open/);
  });
}

test("still restores a drag genuinely cancelled before release", async ({ page }) => {
  await page.locator(".site-motion-trigger").click();
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const pointer = { pointerId: 73, pointerType: "mouse", button: 0, clientX: 100, clientY: 100 };
  await stage.dispatchEvent("pointerdown", pointer);
  await stage.dispatchEvent("pointermove", { ...pointer, buttons: 1, clientY: 250 });
  await expect(dialog.locator("[data-image-dialog-image]")).toHaveAttribute("style", /translate3d/);
  await stage.dispatchEvent("pointercancel", pointer);
  await expect
    .poll(() =>
      dialog.locator(".scrim").evaluate((element) => Number(getComputedStyle(element).opacity)),
    )
    .toBeCloseTo(0.82, 2);
  await expect(dialog.locator("[data-image-dialog-image]")).toHaveCSS("transform", "none");
  await expect(stage).not.toHaveAttribute("data-image-dragging");
  await expect(dialog).toHaveJSProperty("open", true);
});

for (const interruptOpening of [false, true]) {
  test(`keeps toolbar anchored through animated opening and closing (interrupted: ${interruptOpening})`, async ({
    page,
  }) => {
    await page.locator(".site-motion-trigger").click();
    const dialog = page.locator(DIALOG_SELECTOR);
    const source = page.locator(SOURCE_IMAGE_SELECTOR).first();
    await waitForLightboxController(dialog);
    await slowDialogAnimationsForSampling(dialog);
    await source.scrollIntoViewIfNeeded();
    // Repeat to catch animation state left over from the preceding close.
    for (let attempt = 0; attempt < 2; attempt++) {
      await dialog.evaluate((element) => {
        element.removeAttribute("data-test-dialog-opened");
        element.addEventListener(
          "opened",
          () => element.setAttribute("data-test-dialog-opened", ""),
          { once: true },
        );
        const native = element.shadowRoot!.querySelector("dialog")!;
        const toolbar = element.querySelector<HTMLElement>("[data-image-dialog-toolbar]")!;
        const frames: { x: number; y: number; width: number; height: number }[] = [];
        let frameId = 0;
        const sample = () => {
          if (native.open) {
            const rect = toolbar.getBoundingClientRect();
            const transform = new DOMMatrixReadOnly(getComputedStyle(toolbar).transform);
            // The toolbar's own short hiding translation is intentional; its
            // anchor and dimensions must not change when an ancestor animates.
            frames.push({
              x: rect.x - transform.m41,
              y: rect.y - transform.m42,
              width: rect.width,
              height: rect.height,
            });
          }
          frameId = requestAnimationFrame(sample);
        };
        element.addEventListener(
          "open",
          () => {
            frameId = requestAnimationFrame(sample);
          },
          { once: true },
        );
        element.addEventListener(
          "closed",
          () => {
            cancelAnimationFrame(frameId);
            element.setAttribute("data-test-toolbar-frames", JSON.stringify(frames));
          },
          { once: true },
        );
      });
      await source.dispatchEvent("click");
      await expect(dialog).toHaveJSProperty("open", true);
      await expect(dialog).toHaveJSProperty("quick", false);
      if (interruptOpening) {
        await page.waitForTimeout(60);
        await expect(dialog).not.toHaveAttribute("data-test-dialog-opened");
      } else {
        await expect(dialog).toHaveAttribute("data-test-dialog-opened", "");
      }
      await dialog.locator("[data-image-close]").dispatchEvent("click");
      await expect(dialog.locator("dialog")).toBeHidden();
      const frames = JSON.parse((await dialog.getAttribute("data-test-toolbar-frames"))!) as {
        x: number;
        y: number;
        width: number;
        height: number;
      }[];
      expect(frames.length).toBeGreaterThan(2);
      for (const key of ["x", "y", "width", "height"] as const) {
        const values = frames.map((frame) => frame[key]);
        expect(Math.max(...values) - Math.min(...values), `toolbar ${key}`).toBeLessThan(0.75);
      }
    }
  });
}

for (const motion of [false, true]) {
  test(`keeps toolbar screen size at its original layout anchor while pinching (motion: ${motion})`, async ({
    page,
    browserName,
  }) => {
    if (motion) await page.locator(".site-motion-trigger").click();
    const { dialog } = await openLightbox(page);
    const toolbar = dialog.locator("[data-image-dialog-toolbar]");
    const screenBounds = () =>
      toolbar.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const view = visualViewport!;
        return {
          width: box.width * view.scale,
          height: box.height * view.scale,
          top: box.top,
          right: document.documentElement.clientWidth - box.right,
        };
      });
    await expect(toolbar).toHaveCSS("opacity", "1");
    const baseline = await screenBounds();
    const session = browserName === "chromium" ? await page.context().newCDPSession(page) : null;
    try {
      for (const scale of [1.5, 2, 3, 4, 1]) {
        if (session) {
          await session.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
        } else {
          // WebKit's driver cannot pinch. Exercise scaled/offset visual viewport
          // geometry here; Chromium above uses actual browser magnification.
          await page.evaluate((scale) => {
            Object.defineProperties(visualViewport, {
              scale: { configurable: true, value: scale },
              width: { configurable: true, value: innerWidth / scale },
              height: { configurable: true, value: innerHeight / scale },
              offsetLeft: { configurable: true, value: scale > 1 ? 40 : 0 },
              offsetTop: { configurable: true, value: scale > 1 ? 60 : 0 },
            });
            visualViewport!.dispatchEvent(new Event("resize"));
            visualViewport!.dispatchEvent(new Event("scroll"));
          }, scale);
        }
        for (const key of ["width", "height", "top", "right"] as const) {
          await expect
            .poll(async () => Math.abs((await screenBounds())[key] - baseline[key]), {
              message: `screen ${key} at pinch scale ${scale}`,
            })
            .toBeLessThan(0.75);
        }
      }
      await dialog.locator("[data-image-close]").click();
      await expect(dialog.locator("dialog")).toBeHidden();
    } finally {
      if (session) {
        await session.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
        await session.detach();
      }
    }
  });
}
