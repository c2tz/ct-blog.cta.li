import { areSiteAnimationsEnabled } from "../site-motion.js";
import { clamp } from "./support.js";

const TOUCH_GAP_PX = 10;
const TOUCH_DECAY_PER_SECOND = 10;
const TOUCH_VELOCITY_BLEND_SECONDS = 0.06;
const TOUCH_MAX_SETTLE_MS = 650;

// The reference video's last phase covered 90% of the remaining travel in
// ~230 ms. Blend to that decay while honoring the velocity at release.
function settleOffset(from, to, velocity, elapsed) {
  const distance = to - from;
  if (!distance || elapsed >= TOUCH_MAX_SETTLE_MS) return to;
  const seconds = elapsed / 1000;
  const rate = clamp((velocity * 1000) / distance, 0, TOUCH_DECAY_PER_SECOND);
  const integral =
    TOUCH_DECAY_PER_SECOND * seconds +
    (rate - TOUCH_DECAY_PER_SECOND) *
      TOUCH_VELOCITY_BLEND_SECONDS *
      (1 - Math.exp(-seconds / TOUCH_VELOCITY_BLEND_SECONDS));
  const remaining = distance * Math.exp(-integral);
  return Math.abs(remaining) < 0.75 ? to : to - remaining;
}

export const withTouchGallery = (Base) =>
  class extends Base {
    updateTouchGallery(offset) {
      if (!this.touchGallery) {
        this.renderRequest += 1;
        this.pendingIndex = undefined;
        this.cancelImageMotion();
        this.touchGallery = {
          step: this.stage.clientWidth + TOUCH_GAP_PX,
          offset: 0,
          side: 0,
          pixelRatio: window.devicePixelRatio || 1,
        };
        this.stage.setAttribute("data-gallery-swipe-active", "");
      }
      const swipe = this.touchGallery;
      const side = -Math.sign(offset);
      if (side && side !== swipe.side) {
        swipe.neighbor?.remove();
        swipe.side = side;
        swipe.index = (this.currentIndex + side + this.items.length) % this.items.length;
        const item = this.items[swipe.index];
        const neighbor = document.createElement("img");
        neighbor.className = "site-image-dialog-image site-image-dialog-image--swipe-neighbor";
        neighbor.alt = "";
        neighbor.setAttribute("aria-hidden", "true");
        neighbor.decoding = "async";
        neighbor.draggable = false;
        this.setOptionalNumericAttribute(neighbor, "width", item.width);
        this.setOptionalNumericAttribute(neighbor, "height", item.height);
        neighbor.src = item.src;
        swipe.neighbor = neighbor;
        this.stage.insertBefore(neighbor, this.image);
      }

      this.paintTouchGallery(swipe, clamp(offset, -swipe.step, swipe.step));
    }

    paintTouchGallery(swipe, offset) {
      swipe.offset = offset;
      // Keep the layers on the same device pixel grid. In particular, stop
      // resampling thin lines in a graph during the last pixels of the slide.
      const paintedOffset = Math.round(offset * swipe.pixelRatio) / swipe.pixelRatio;
      this.image.style.transform = `translate3d(${paintedOffset}px, 0, 0)`;
      if (swipe.neighbor) {
        const neighborOffset = paintedOffset + swipe.side * swipe.step;
        swipe.neighbor.style.transform = `translate3d(${neighborOffset}px, 0, 0)`;
      }
    }

    async settleTouchGallery(advance, velocity = 0) {
      const swipe = this.touchGallery;
      if (!swipe || swipe.settling) return;
      swipe.settling = true;
      this.stage.setAttribute("data-gallery-swipe-settling", "");

      if (advance) {
        const neighbor = swipe.neighbor;
        if (neighbor) {
          try {
            await neighbor.decode?.();
          } catch {
            // A late decode error can follow a successfully loaded image.
          }
        }
        if (this.touchGallery !== swipe) return;
        if (neighbor?.complete && neighbor.naturalWidth > 0) swipe.targetIndex = swipe.index;
      }

      const target = swipe.targetIndex === undefined ? 0 : -swipe.side * swipe.step;
      const from = swipe.offset;
      if (!areSiteAnimationsEnabled() || Math.abs(target - from) < 0.75) {
        this.finishTouchGallery();
        return;
      }

      const start = performance.now();
      const frame = (now) => {
        if (this.touchGallery !== swipe) return;
        const next = settleOffset(from, target, velocity, Math.max(0, now - start));
        this.paintTouchGallery(swipe, next);
        if (next === target) this.finishTouchGallery();
        else swipe.frame = requestAnimationFrame(frame);
      };
      swipe.frame = requestAnimationFrame(frame);
    }

    finishTouchGallery() {
      const swipe = this.touchGallery;
      if (!swipe) return;
      const index = swipe.targetIndex;
      const neighbor = swipe.neighbor;
      if (
        index === undefined ||
        !neighbor ||
        !this.isOpen ||
        this.isClosing ||
        this.gestureNavigationBlocked()
      ) {
        this.cancelTouchGallery();
        return;
      }

      // Keep the exact image Safari has already painted. Removing it and
      // assigning its URL to a different element can expose a blank frame.
      const previous = this.image;
      swipe.neighbor = undefined;
      this.cancelTouchGallery();
      neighbor.classList.remove("site-image-dialog-image--swipe-neighbor");
      neighbor.removeAttribute("aria-hidden");
      neighbor.setAttribute("data-image-dialog-image", "");
      this.image = neighbor;
      previous.remove();

      this.setControlsVisible(true);
      void this.renderCurrent(undefined, index);
    }

    cancelTouchGallery() {
      const swipe = this.touchGallery;
      if (!swipe) return;
      this.touchGallery = undefined;
      if (swipe.frame !== undefined) cancelAnimationFrame(swipe.frame);
      swipe.neighbor?.remove();
      this.image.style.removeProperty("transform");
      this.stage.removeAttribute("data-gallery-swipe-active");
      this.stage.removeAttribute("data-gallery-swipe-settling");
    }
  };
