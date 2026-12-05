import { expect, test, openLightbox, swipe } from "./image-preview-fixture";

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
    await expect(stage).toHaveCSS("touch-action", "pinch-zoom");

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
    await touch("down", startX);
    await expect(neighbor).toHaveCount(0);
    for (const offset of [-24, -100]) {
      await touch("move", startX + offset);
      const transform = `matrix(1, 0, 0, 1, ${offset}, 0)`;
      await expect(image).toHaveCSS("transform", transform);
      await expect(neighbor).toHaveCSS("transform", transform);
      await expect(neighbor).toHaveJSProperty("complete", true);
      expect(
        await neighbor.evaluate((element) => (element as HTMLImageElement).naturalWidth),
      ).toBeGreaterThan(0);
      const [current, incoming] = await Promise.all([image.boundingBox(), neighbor.boundingBox()]);
      expect(incoming!.x).toBeCloseTo(current!.x + current!.width + 40, 0);
      await expect(status).toHaveText(/^Image 1 sur 2/);
    }
    await page.waitForTimeout(110);
    await touch("up", endX);
    await cdp?.detach();

    await expect.poll(() => page.evaluate(() => "releaseSwipeDecode" in window)).toBe(true);
    await expect(status).toHaveText(/^Image 1 sur 2/);
    await expect(image).toHaveCSS("transform", "matrix(1, 0, 0, 1, -100, 0)");
    await expect(neighbor).toHaveCSS("transform", "matrix(1, 0, 0, 1, -100, 0)");
    await page.evaluate(() =>
      (window as Window & { releaseSwipeDecode?: () => void }).releaseSwipeDecode?.(),
    );
    await expect(status).toHaveText(/^Image 2 sur 2/);
    await expect(neighbor).toHaveCount(0);
    if (motion === "on") {
      await expect(rail).toHaveAttribute("data-direction", "next");
      await expect(rail).toHaveCSS("--image-swipe-offset", "-100px");
      await expect(rail).toHaveCSS("animation-duration", "0.8s");
      await expect(rail).toHaveCSS("animation-timing-function", "cubic-bezier(0.17, 0.83, 0.1, 1)");
    } else {
      await expect(rail).not.toHaveAttribute("data-direction");
      await expect(rail.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);
    }
    await expect(rail.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);
    await swipe(stage, "right");
    await expect(status).toHaveText(/^Image 1 sur 2/);
  });
}

test("holds the rail when a finger returns and skips the next rapid finish", async ({ page }) => {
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

  await pointer("down", -100, 43);
  await pointer("move", 100, 43);
  await pointer("up", 100, 43);
  await expect(status).toHaveText(/^Image 1 sur 2/);
  await expect(rail).not.toHaveAttribute("data-direction");
  await expect(rail.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);
});
