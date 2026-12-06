import { expect, test, openLightbox, swipe, tap } from "./image-preview-fixture";

for (const motion of ["off", "on"] as const) {
  test(`keeps the first phone swipe from snapping back with motion ${motion}`, async ({
    page,
    browserName,
  }) => {
    test.skip(
      !(await page.evaluate(() => matchMedia("(hover: none) and (pointer: coarse)").matches)),
      "Touch-only gallery layout",
    );
    if (motion === "on") await page.locator(".site-motion-trigger").click();
    const { dialog } = await openLightbox(page);
    const stage = dialog.locator("[data-image-dialog-stage]");
    const rail = stage.locator("[data-image-dialog-rail]");
    const image = rail.locator("[data-image-dialog-image]");
    const status = dialog.locator("[data-image-status]");
    await expect(dialog.getByRole("group", { name: "Miniatures de la galerie" })).toBeHidden();
    await expect(dialog.getByRole("button", { name: "Image précédente" })).toBeHidden();
    await expect(dialog.getByRole("button", { name: "Image suivante" })).toBeHidden();
    await expect(image).toHaveCSS("padding-bottom", "0px");
    await expect(stage).toHaveCSS("touch-action", "none");

    if (motion === "off") {
      await page.evaluate(() => {
        const decode = HTMLImageElement.prototype.decode;
        const testWindow = window as Window & { releaseSwipeDecode?: () => void };
        HTMLImageElement.prototype.decode = async function () {
          HTMLImageElement.prototype.decode = decode;
          await new Promise<void>((resolve) => {
            testWindow.releaseSwipeDecode = resolve;
          });
          return decode.call(this);
        };
      });
    }
    const box = (await stage.boundingBox())!;
    const startX = Math.round(box.x + box.width * 0.7);
    const y = Math.round(box.y + box.height * 0.5);
    const endX = startX - 100;
    const neighbor = rail.locator(".site-image-dialog-image--swipe-neighbor");
    const cdp = browserName === "chromium" ? await page.context().newCDPSession(page) : null;
    const touch = async (type: "down" | "move" | "up", x: number) => {
      if (cdp) {
        const cdpType = { down: "touchStart", move: "touchMove", up: "touchEnd" } as const;
        await cdp.send("Input.dispatchTouchEvent", {
          type: cdpType[type],
          touchPoints: type === "up" ? [] : [{ x, y }],
        });
      } else {
        await stage.dispatchEvent(`pointer${type}`, {
          isPrimary: true,
          pointerType: "touch",
          pointerId: 45,
          clientX: x,
          clientY: y,
          button: 0,
          buttons: type === "up" ? 0 : 1,
          bubbles: true,
        });
      }
    };
    const standby = rail.locator(".site-image-dialog-image--swipe-standby");
    await expect(standby).toHaveCount(1);
    await expect(standby).toHaveCSS("visibility", "hidden");
    await standby.evaluate((element) => element.setAttribute("data-before-swipe", ""));
    await touch("down", startX);
    await expect(neighbor).toHaveCount(0);
    for (const offset of [-24, -100]) {
      await touch("move", startX + offset);
      const transform = `matrix(1, 0, 0, 1, ${offset}, 0)`;
      await expect(image).toHaveCSS("transform", transform);
      await expect(neighbor).toHaveCSS("transform", transform);
      await expect(neighbor).toHaveAttribute("data-before-swipe");
      await expect(neighbor).toHaveJSProperty("complete", true);
      expect(
        await neighbor.evaluate((element) => (element as HTMLImageElement).naturalWidth),
      ).toBeGreaterThan(0);
      const [current, incoming] = await Promise.all([image.boundingBox(), neighbor.boundingBox()]);
      expect(incoming!.x).toBeCloseTo(current!.x + current!.width + 36, 0);
      await expect(status).toHaveText(/^Image 1 sur 2/);
    }
    // Force the fallback path only when exercising a pending decode.
    if (motion === "off") {
      await neighbor.evaluate((element) =>
        Object.defineProperty(element, "complete", { configurable: true, value: false }),
      );
    } else {
      await neighbor.evaluate((element) => element.setAttribute("data-dragged-neighbor", ""));
    }
    await page.waitForTimeout(110);
    await touch("up", endX);
    await cdp?.detach();

    if (motion === "off") {
      await expect.poll(() => page.evaluate(() => "releaseSwipeDecode" in window)).toBe(true);
      await expect(status).toHaveText(/^Image 1 sur 2/);
      await expect(image).toHaveCSS("transform", "matrix(1, 0, 0, 1, -100, 0)");
      await expect(neighbor).toHaveCSS("transform", "matrix(1, 0, 0, 1, -100, 0)");
      await page.evaluate(() =>
        (window as Window & { releaseSwipeDecode?: () => void }).releaseSwipeDecode?.(),
      );
    }
    await expect(status).toHaveText(/^Image 2 sur 2/);
    await expect(neighbor).toHaveCount(0);
    if (motion === "on") {
      await expect(rail).toHaveAttribute("data-direction", "next");
      await expect(rail).toHaveCSS("--image-swipe-offset", "-100px");
      await expect(image).toHaveAttribute("data-dragged-neighbor");
      const finish = await rail.evaluate((element) => {
        const supportsLinear = CSS.supports("animation-timing-function", "linear(0, 1)");
        const styles = getComputedStyle(element);
        return {
          supportsLinear,
          easing: styles.animationTimingFunction,
          duration: Number.parseFloat(styles.animationDuration),
        };
      });
      expect(finish.easing).toMatch(finish.supportsLinear ? /^linear\(/ : /^cubic-bezier\(/);
      expect(finish.duration).toBeGreaterThanOrEqual(0.21);
      expect(finish.duration).toBeLessThanOrEqual(0.58);
    } else {
      await expect(rail).not.toHaveAttribute("data-direction");
      await expect(rail.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);
    }
    await expect(rail.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);
    await swipe(stage, "right");
    await expect(status).toHaveText(/^Image 1 sur 2/);
  });
}

test("holds the rail when a finger returns and still animates a separate quick swipe", async ({ page }) => {
  test.skip(
    !(await page.evaluate(() => matchMedia("(hover: none) and (pointer: coarse)").matches)),
    "Touch-only gallery layout",
  );
  await page.locator(".site-motion-trigger").click();
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const rail = stage.locator("[data-image-dialog-rail]");
  const status = dialog.locator("[data-image-status]");
  const box = (await stage.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const pointer = (kind: string, dx: number, id: number) =>
    stage.dispatchEvent(`pointer${kind}`, {
      pointerType: "touch",
      isPrimary: true,
      pointerId: id,
      clientX: x + dx,
      clientY: y,
      button: 0,
      buttons: kind === "up" ? 0 : 1,
      bubbles: true,
    });

  await pointer("down", 50, 41);
  await pointer("move", -50, 41);
  await page.waitForTimeout(110);
  await pointer("up", -50, 41);
  await expect(rail).toHaveAttribute("data-direction", "next");
  await expect(status).toHaveText(/^Image 2 sur 2/);

  await pointer("down", -70, 42);
  await expect(rail).toHaveCSS("animation-play-state", "paused");
  await expect(rail).toHaveAttribute("data-direction", "next");
  const frozen = await rail.evaluate((element) => getComputedStyle(element).transform);
  expect(frozen).not.toBe("none");
  await page.waitForTimeout(70);
  await expect(rail).toHaveCSS("transform", frozen);
  await pointer("up", -70, 42);
  await expect(rail).toHaveCSS("animation-play-state", "running");

  // Start the reversal at a fixed point in the first slide. Its outgoing
  // image is already visible at the left edge, so it must not be replaced.
  await rail.evaluate((element) => {
    const animation = element.getAnimations()[0];
    animation.pause();
    animation.currentTime = 100;
    element
      .querySelector(".site-image-dialog-image--outgoing")
      ?.setAttribute("data-before-reversal", "");
  });
  const outgoing = rail.locator("[data-before-reversal]");
  const before = (await outgoing.boundingBox())!.x;
  await pointer("down", -100, 43);
  await pointer("move", -80, 43);
  await expect(rail.locator(".site-image-dialog-image--swipe-neighbor")).toHaveAttribute(
    "data-before-reversal",
  );
  expect((await outgoing.boundingBox())!.x).toBeCloseTo(before + 20, 0);
  await pointer("move", 100, 43);
  await pointer("up", 100, 43);
  await expect(status).toHaveText(/^Image 1 sur 2/);
  await expect(rail).toHaveAttribute("data-direction", "previous");
});

test("keeps isolated flicks animated and skips only a sustained swipe burst", async ({ page }) => {
  test.skip(
    !(await page.evaluate(() => matchMedia("(hover: none) and (pointer: coarse)").matches)),
    "Touch-only gallery layout",
  );
  await page.locator(".site-motion-trigger").click();
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const rail = stage.locator("[data-image-dialog-rail]");
  const status = dialog.locator("[data-image-status]");

  // Drive the gesture clock explicitly so assertion and rendering delays
  // do not determine whether successive swipes count as a burst.
  await stage.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const clock = { now: performance.now() };
    const fixtures = window as Window & {
      galleryFlick?: (gap: number, duration: number) => void;
      restoreGalleryClock?: () => void;
    };
    const descriptor = Object.getOwnPropertyDescriptor(performance, "now");
    Object.defineProperty(performance, "now", {
      configurable: true,
      value: () => clock.now,
    });
    fixtures.restoreGalleryClock = () => {
      if (descriptor) Object.defineProperty(performance, "now", descriptor);
      else Reflect.deleteProperty(performance, "now");
    };
    fixtures.galleryFlick = (gap, duration) => {
      clock.now += gap;
      const send = (type: string, fraction: number) =>
        element.dispatchEvent(
          new PointerEvent(`pointer${type}`, {
            bubbles: true,
            pointerType: "touch",
            isPrimary: true,
            pointerId: 55,
            clientX: rect.left + rect.width * fraction,
            clientY: rect.top + rect.height / 2,
            button: 0,
            buttons: type === "up" ? 0 : 1,
          }),
        );
      send("down", 0.96);
      clock.now += duration;
      send("move", 0.04);
      clock.now += 1;
      send("up", 0.04);
    };
  });

  const flick = (gap: number, duration = 16) =>
    page.evaluate(
      ({ gap, duration }) =>
        (window as Window & { galleryFlick?: (gap: number, duration: number) => void }).galleryFlick?.(
          gap,
          duration,
        ),
      { gap, duration },
    );
  try {
    await flick(0);
    await expect(status).toHaveText(/^Image 2 sur 2/);
    await expect(rail).toHaveAttribute("data-direction", "next");

    await flick(200, 220);
    await expect(status).toHaveText(/^Image 1 sur 2/);
    await expect(rail).not.toHaveAttribute("data-direction");

    await flick(285);
    await expect(status).toHaveText(/^Image 2 sur 2/);
    await expect(rail).toHaveAttribute("data-direction", "next");

    await flick(85, 460);
    await expect(status).toHaveText(/^Image 1 sur 2/);
    await expect(rail).toHaveAttribute("data-direction", "next");

    await flick(85, 150);
    await expect(status).toHaveText(/^Image 2 sur 2/);
    await expect(rail).not.toHaveAttribute("data-direction");
    await expect(rail.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);

    await flick(650);
    await expect(status).toHaveText(/^Image 1 sur 2/);
    await expect(rail).toHaveAttribute("data-direction", "next");

    await flick(85);
    await expect(status).toHaveText(/^Image 2 sur 2/);
    await expect(rail).not.toHaveAttribute("data-direction");
  } finally {
    await page.evaluate(() =>
      (window as Window & { restoreGalleryClock?: () => void }).restoreGalleryClock?.(),
    );
  }
});

test("pinches the photo without moving or scaling the lightbox or page", async ({
  page,
  browserName,
}) => {
  test.skip(
    !(await page.evaluate(() => matchMedia("(hover: none) and (pointer: coarse)").matches)),
    "Touch-only gallery layout",
  );
  const { dialog } = await openLightbox(page);
  const stage = dialog.locator("[data-image-dialog-stage]");
  const image = stage.locator("[data-image-dialog-image]");
  const source = await image.getAttribute("src");
  const box = (await stage.boundingBox())!;
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height / 2);
  await expect(dialog.getByRole("button", { name: "Zoom avant" })).toBeHidden();

  const cdp = browserName === "chromium" ? await page.context().newCDPSession(page) : null;
  const fingers = async (near: number, far: number) => {
    if (cdp) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: x - near, y, id: 1 }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [
          { x: x - near, y, id: 1 },
          { x: x + near, y, id: 2 },
        ],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          { x: x - far, y, id: 1 },
          { x: x + far, y, id: 2 },
        ],
      });
      return;
    }
    for (const [type, span] of [
      ["pointerdown", near],
      ["pointermove", far],
    ] as const) {
      for (const [id, sign] of [
        [61, -1],
        [62, 1],
      ] as const) {
        await stage.dispatchEvent(type, {
          pointerType: "touch",
          pointerId: id,
          isPrimary: id === 61,
          clientX: x + sign * span,
          clientY: y,
          button: 0,
          buttons: 1,
          bubbles: true,
        });
      }
    }
  };
  const release = async () => {
    if (cdp) return cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    for (const id of [61, 62]) {
      await stage.dispatchEvent("pointerup", {
        pointerType: "touch",
        pointerId: id,
        isPrimary: id === 61,
        clientX: x,
        clientY: y,
        bubbles: true,
      });
    }
  };
  const scale = () =>
    image.evaluate((element) => {
      const transform = getComputedStyle(element).transform;
      return transform === "none" ? 1 : new DOMMatrixReadOnly(transform).m11;
    });

  await fingers(32, 96);
  await expect(stage).toHaveAttribute("data-photo-zoomed", "");
  await expect.poll(scale).toBeCloseTo(3, 0);
  expect(await stage.boundingBox()).toEqual(box);
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(1);
  await expect(image).toHaveAttribute("src", source!);
  await expect(image).toBeVisible();
  await release();

  await fingers(96, 22);
  await expect.poll(scale).toBe(1);
  expect(await stage.boundingBox()).toEqual(box);
  await expect(image).toHaveAttribute("src", source!);
  await expect(image).toBeVisible();
  await release();
  await cdp?.detach();
  await expect(stage).not.toHaveAttribute("data-photo-zoomed");

  await tap(stage, 71);
  await tap(stage, 72);
  await expect.poll(scale).toBe(2.5);
  await expect(dialog.locator("[data-image-status]")).toHaveText(/^Image 1 sur 2/);
});
