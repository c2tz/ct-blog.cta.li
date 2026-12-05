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
    if (browserName === "chromium") {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: startX, y }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: endX, y }],
      });
      await expect(image).toHaveCSS("transform", "matrix(1, 0, 0, 1, -100, 0)");
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await cdp.detach();
    } else {
      for (const [type, x] of [
        ["pointerdown", startX],
        ["pointermove", endX],
        ["pointerup", endX],
      ] as const) {
        await stage.dispatchEvent(type, {
          isPrimary: true,
          pointerType: "touch",
          pointerId: 45,
          clientX: x,
          clientY: y,
          button: 0,
          buttons: type === "pointerup" ? 0 : 1,
          bubbles: true,
        });
      }
    }

    await expect.poll(() => page.evaluate(() => "releaseSwipeDecode" in window)).toBe(true);
    await expect(status).toHaveText(/^Image 1 sur 2/);
    await expect(image).toHaveCSS("transform", "matrix(1, 0, 0, 1, -100, 0)");
    await page.evaluate(() =>
      (window as Window & { releaseSwipeDecode?: () => void }).releaseSwipeDecode?.(),
    );
    await expect(status).toHaveText(/^Image 2 sur 2/);
    if (motion === "on") {
      await expect(rail).toHaveAttribute("data-direction", "next");
      await expect(rail).toHaveCSS("--image-swipe-offset", "-100px");
    } else {
      await expect(rail).not.toHaveAttribute("data-direction");
      await expect(rail.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);
    }
    await expect(rail.locator(".site-image-dialog-image--outgoing")).toHaveCount(0);
    await swipe(stage, "right");
    await expect(status).toHaveText(/^Image 1 sur 2/);
  });
}
