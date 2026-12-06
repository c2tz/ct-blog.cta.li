import { areSiteAnimationsEnabled } from "../site-motion.js";
import { clamp } from "./support.js";

const TOUCH_GAP_PX = 10;
const TOUCH_UNREADY_MAX_OFFSET = 24;
const TOUCH_DECODE_WAIT_MS = 250;
const TOUCH_DECAY_PER_SECOND = 10;
const TOUCH_VELOCITY_BLEND_SECONDS = 0.06;
const TOUCH_MAX_SETTLE_MS = 650;
const TOUCH_SAMPLE_MS = 1000 / 120;
const TOUCH_LAYER_CLASS = "site-image-dialog-image--touch-layer";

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
  return Math.abs(remaining) < 1 ? to : to - remaining;
}

function swipeFrames(from, target, velocity) {
  const keyframes = [];
  for (let elapsed = 0; ; elapsed += TOUCH_SAMPLE_MS) {
    const next = settleOffset(from, target, velocity, elapsed);
    keyframes.push({ elapsed, next });
    if (next === target) return { keyframes, duration: elapsed };
  }
}

async function decodeTouchImage(image, src) {
  if (typeof image.decode === "function") {
    image.src = src;
    try {
      await image.decode();
      return true;
    } catch {
      return false;
    }
  }
  return new Promise((resolve) => {
    image.addEventListener("load", () => resolve(true), { once: true });
    image.addEventListener("error", () => resolve(false), { once: true });
    image.src = src;
  });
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
        this.image.classList.add(TOUCH_LAYER_CLASS);
      }
      const swipe = this.touchGallery;
      const side = -Math.sign(offset);
      if (side && side !== swipe.side) {
        const index = (this.currentIndex + side + this.items.length) % this.items.length;
        swipe.side = side;
        if (index !== swipe.index) {
          swipe.neighbor?.remove();
          swipe.index = index;
          const item = this.items[index];
          const incoming = this.prepareTouchImage(item);
          this.preparedTouchImages.delete(item.src);
          swipe.incoming = incoming;
          swipe.neighbor = incoming.image;
          if (!incoming.ready) {
            void incoming.decoded.then((ready) => {
              if (!ready || swipe.settling) return;
              if (this.touchGallery !== swipe || swipe.incoming !== incoming) return;
              this.paintTouchGallery(swipe, swipe.offset);
            });
          }
        }
      }

      // A loaded URL is not necessarily a painted image in WebKit. Don't let the
      // outgoing photo slide away while the actual element that replaces it decodes.
      const waitingForDecode = swipe.incoming && !swipe.incoming.ready;
      const limit = waitingForDecode ? TOUCH_UNREADY_MAX_OFFSET : swipe.step;
      this.paintTouchGallery(swipe, clamp(offset, -limit, limit));
    }

    prepareTouchImage(item) {
      this.preparedTouchImages ??= new Map();
      const prepared = this.preparedTouchImages.get(item.src);
      if (prepared) return prepared;

      const image = document.createElement("img");
      image.className = "site-image-dialog-image site-image-dialog-image--swipe-neighbor";
      image.classList.add(TOUCH_LAYER_CLASS);
      image.alt = "";
      image.setAttribute("aria-hidden", "true");
      image.decoding = "async";
      image.draggable = false;
      this.setOptionalNumericAttribute(image, "width", item.width);
      this.setOptionalNumericAttribute(image, "height", item.height);
      const entry = { image, ready: false, decoded: undefined };
      const decoded = decodeTouchImage(image, item.src);
      entry.decoded = decoded.then((ready) => {
        entry.ready = ready && image.naturalWidth > 0;
        if (!entry.ready && this.preparedTouchImages.get(item.src) === entry) {
          this.preparedTouchImages.delete(item.src);
        }
        return entry.ready;
      });
      this.preparedTouchImages.set(item.src, entry);
      return entry;
    }

    preloadTouchImages(items) {
      const keep = new Set(items.map((item) => item.src));
      const preparedSources = this.preparedTouchImages?.keys() ?? [];
      for (const src of preparedSources) {
        if (!keep.has(src)) this.preparedTouchImages.delete(src);
      }
      for (const item of items) this.prepareTouchImage(item);
    }

    async waitForTouchImage(incoming) {
      if (incoming.ready) return true;
      let timer;
      const timeout = new Promise((resolve) => {
        timer = window.setTimeout(() => resolve(false), TOUCH_DECODE_WAIT_MS);
      });
      const ready = await Promise.race([incoming.decoded, timeout]);
      window.clearTimeout(timer);
      return ready;
    }

    paintTouchGallery(swipe, offset) {
      swipe.offset = offset;
      // Keep the layers on the same device pixel grid. In particular, stop
      // resampling thin lines in a graph during the last pixels of the slide.
      const paintedOffset = Math.round(offset * swipe.pixelRatio) / swipe.pixelRatio;
      this.image.style.transform = `translate3d(${paintedOffset}px, 0, 0)`;
      if (swipe.incoming?.ready) {
        const neighbor = swipe.incoming.image;
        const neighborOffset = paintedOffset + swipe.side * swipe.step;
        neighbor.style.transform = `translate3d(${neighborOffset}px, 0, 0)`;
        if (!neighbor.isConnected) this.stage.insertBefore(neighbor, this.image);
      }
    }

    async settleTouchGallery(advance, velocity = 0) {
      const swipe = this.touchGallery;
      if (!swipe || swipe.settling) return;
      const settleToken = {};
      swipe.settleToken = settleToken;
      swipe.settling = true;
      this.stage.setAttribute("data-gallery-swipe-settling", "");

      if (advance && swipe.incoming) {
        const ready = await this.waitForTouchImage(swipe.incoming);
        if (this.touchGallery !== swipe || swipe.settleToken !== settleToken) return;
        if (ready) {
          swipe.targetIndex = swipe.index;
          this.paintTouchGallery(swipe, swipe.offset);
        }
      }

      const target = swipe.targetIndex === undefined ? 0 : -swipe.side * swipe.step;
      const from = swipe.offset;
      if (!areSiteAnimationsEnabled() || Math.abs(target - from) < 0.75) {
        this.finishTouchGallery();
        return;
      }

      if (this.startTouchCompositorSettle(swipe, from, target, velocity)) return;
      const start = performance.now();
      const frame = (now) => {
        if (this.touchGallery !== swipe || swipe.settleToken !== settleToken) return;
        const next = settleOffset(from, target, velocity, Math.max(0, now - start));
        this.paintTouchGallery(swipe, next);
        if (next === target) this.finishTouchGallery();
        else swipe.frame = requestAnimationFrame(frame);
      };
      swipe.frame = requestAnimationFrame(frame);
    }

    startTouchCompositorSettle(swipe, from, target, velocity) {
      const layers = [{ element: this.image, offset: 0 }];
      if (swipe.neighbor?.isConnected) {
        layers.push({ element: swipe.neighbor, offset: swipe.side * swipe.step });
      }
      const timeline = document.timeline;
      const startTime = timeline?.currentTime;
      if (
        typeof startTime !== "number" ||
        layers.some(({ element }) => typeof element.animate !== "function")
      ) {
        return false;
      }

      const { keyframes, duration } = swipeFrames(from, target, velocity);
      if (!duration) return false;
      swipe.animations = [];
      try {
        // All transforms run on the compositor and use one clock, rather
        // than rewriting the two image transforms on every JavaScript frame.
        for (const { element, offset } of layers) {
          const animation = element.animate(
            keyframes.map(({ elapsed, next }) => ({
              offset: elapsed / duration,
              transform: `translate3d(${next + offset}px, 0, 0)`,
            })),
            { duration, fill: "both" },
          );
          swipe.animations.push(animation);
          animation.startTime = startTime;
        }
        swipe.animations[0].onfinish = () => {
          if (this.touchGallery === swipe) this.finishTouchGallery();
        };
        return true;
      } catch {
        this.cancelTouchCompositorSettle(swipe);
        return false;
      }
    }

    cancelTouchCompositorSettle(swipe) {
      for (const animation of swipe.animations ?? []) {
        animation.onfinish = null;
        animation.cancel();
      }
      swipe.animations = undefined;
    }

    interruptTouchGallery() {
      const swipe = this.touchGallery;
      if (!swipe?.settling) return 0;

      // Read where Safari is actually painting the rail, not the original
      // inline translation preserved underneath the compositor animation.
      const transform = getComputedStyle(this.image).transform;
      const painted = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41;
      const offset = Number.isFinite(painted) ? painted : swipe.offset;
      const targetIndex = swipe.targetIndex;
      const incoming = swipe.neighbor;
      swipe.settleToken = undefined;
      swipe.settling = false;
      swipe.targetIndex = undefined;
      if (swipe.frame !== undefined) cancelAnimationFrame(swipe.frame);
      swipe.frame = undefined;
      this.cancelTouchCompositorSettle(swipe);
      this.stage.removeAttribute("data-gallery-swipe-settling");

      if (targetIndex !== undefined && incoming && Math.abs(offset) >= swipe.step / 2) {
        const outgoing = this.image;
        const outgoingIndex = this.currentIndex;
        this.promoteTouchImage(incoming);
        outgoing.removeAttribute("data-image-dialog-image");
        outgoing.setAttribute("aria-hidden", "true");
        outgoing.classList.add("site-image-dialog-image--swipe-neighbor");
        // Rebase around the incoming image without removing the still-visible
        // edge of the outgoing one or changing either image's screen position.
        const rebased = offset + swipe.side * swipe.step;
        swipe.side *= -1;
        swipe.index = outgoingIndex;
        swipe.neighbor = outgoing;
        swipe.incoming = { image: outgoing, ready: true };
        this.paintTouchGallery(swipe, rebased);
        this.selectGalleryItem(this.items[targetIndex], targetIndex);
        this.preloadAdjacentImages();
      } else {
        this.paintTouchGallery(swipe, offset);
      }
      return swipe.offset;
    }

    promoteTouchImage(image) {
      image.classList.remove("site-image-dialog-image--swipe-neighbor");
      image.removeAttribute("aria-hidden");
      image.setAttribute("data-image-dialog-image", "");
      this.image = image;
    }

    clearTouchImageLayer() {
      this.image.classList.remove(TOUCH_LAYER_CLASS);
      this.preparedTouchImages?.clear();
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
      // Commit the final geometry before removing the animations or the old
      // image. Both elements keep the same stacking order during the handoff.
      this.paintTouchGallery(swipe, -swipe.side * swipe.step);
      swipe.neighbor = undefined;
      this.promoteTouchImage(neighbor);
      this.cancelTouchGallery();
      previous.remove();

      this.setControlsVisible(true);
      void this.renderCurrent(undefined, index);
    }

    cancelTouchGallery() {
      const swipe = this.touchGallery;
      if (!swipe) return;
      this.touchGallery = undefined;
      if (swipe.frame !== undefined) cancelAnimationFrame(swipe.frame);
      this.cancelTouchCompositorSettle(swipe);
      swipe.neighbor?.remove();
      this.image.style.removeProperty("transform");
      this.stage.removeAttribute("data-gallery-swipe-settling");
    }
  };
