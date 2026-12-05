import { areSiteAnimationsEnabled } from "../site-motion.js";
import { clamp } from "./support.js";

const MAX_ZOOM = 8;
const TAP_ZOOM = 2.5;
const ORIGIN = { x: 0, y: 0, scale: 1 };

const center = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (event) => ({ x: event.clientX, y: event.clientY });

export class PhotoZoom {
  state = { ...ORIGIN };
  points = new Map();
  claimed = false;
  gesture = undefined;
  animation = undefined;

  constructor(viewer, controls, signal) {
    this.viewer = viewer;
    this.stage = viewer.stage;
    this.controls = controls;
    this.minus = controls.querySelector("[data-photo-zoom-out]");
    this.plus = controls.querySelector("[data-photo-zoom-in]");
    this.range = controls.querySelector("input");
    const options = { signal, capture: true };
    this.stage.addEventListener("gesturestart", this.suppressNativePinch, options);
    this.stage.addEventListener("gesturechange", this.suppressNativePinch, options);
    this.stage.addEventListener("gestureend", this.suppressNativePinch, options);
    this.stage.addEventListener("pointerdown", this.down, options);
    this.stage.addEventListener("pointermove", this.move, options);
    this.stage.addEventListener("pointerup", this.up, options);
    this.stage.addEventListener("pointercancel", this.cancel, options);
    this.stage.addEventListener("lostpointercapture", this.cancel, options);
    this.minus.addEventListener("click", () => this.step(-1), { signal });
    this.plus.addEventListener("click", () => this.step(1), { signal });
    this.range.addEventListener("input", () => this.setScale(Number(this.range.value)), { signal });
    this.resize = new ResizeObserver(() => {
      if (this.state.scale > 1 && !this.claimed) this.commit(this.bound(this.state));
    });
    this.resize.observe(this.stage);
    signal.addEventListener("abort", () => this.resize.disconnect(), { once: true });
    this.updateControls();
  }

  get touchOnly() {
    return matchMedia("(hover: none) and (pointer: coarse)").matches;
  }

  get supportsTouch() {
    return this.touchOnly || matchMedia("(any-pointer: coarse)").matches;
  }

  get focusables() {
    return [this.minus, this.range, this.plus];
  }

  geometry() {
    const rect = this.stage.getBoundingClientRect();
    const image = this.viewer.image;
    const width = this.stage.clientWidth;
    const padding = Number.parseFloat(getComputedStyle(image).paddingBottom) || 0;
    const height = Math.max(1, this.stage.clientHeight - padding);
    const sourceWidth = image.naturalWidth || width || 1;
    const sourceHeight = image.naturalHeight || height;
    const fit = Math.min(width / sourceWidth, height / sourceHeight);
    return {
      center: { x: rect.left + width / 2, y: rect.top + height / 2 },
      pivotY: height / 2,
      width,
      height,
      photoWidth: sourceWidth * fit,
      photoHeight: sourceHeight * fit,
    };
  }

  limits(scale, geometry = this.geometry()) {
    return {
      x: Math.max(0, (geometry.photoWidth * scale - geometry.width) / 2),
      y: Math.max(0, (geometry.photoHeight * scale - geometry.height) / 2),
    };
  }

  bound(state, rubber = false, geometry) {
    const scale = clamp(state.scale, 1, MAX_ZOOM);
    const limits = this.limits(scale, geometry);
    const constrain = (value, limit) => {
      const bound = clamp(value, -limit, limit);
      return bound + (rubber ? (value - bound) / 4 : 0);
    };
    return { scale, x: constrain(state.x, limits.x), y: constrain(state.y, limits.y) };
  }

  commit(next, animate = false, geometry = this.geometry()) {
    const image = this.viewer.image;
    const previous = animate ? getComputedStyle(image).transform : undefined;
    this.animation?.cancel();
    this.animation = undefined;
    this.state = next;
    const transformed = next.scale !== 1 || next.x !== 0 || next.y !== 0;
    const transform = transformed
      ? `translate3d(${next.x}px, ${next.y}px, 0) scale(${next.scale})`
      : "none";
    this.stage.toggleAttribute("data-photo-zoomed", next.scale > 1);
    if (transformed) {
      image.style.setProperty("--photo-local-transform", transform);
      image.style.transformOrigin = `50% ${geometry.pivotY}px`;
    } else {
      image.style.removeProperty("--photo-local-transform");
      image.style.removeProperty("transform-origin");
    }
    if (previous && previous !== transform && areSiteAnimationsEnabled()) {
      // Keep the pivot identical while returning to the fitted image.
      const pivot = `50% ${geometry.pivotY}px`;
      this.animation = image.animate(
        [
          { transform: previous, transformOrigin: pivot },
          { transform, transformOrigin: pivot },
        ],
        { duration: 300, easing: "ease-out" },
      );
    }
    this.updateControls();
  }

  updateControls() {
    this.range.value = String(this.state.scale);
    this.range.setAttribute("aria-valuetext", `${Math.round(this.state.scale * 100)} %`);
    this.minus.disabled = this.state.scale <= 1;
    this.plus.disabled = this.state.scale >= MAX_ZOOM;
  }

  reset() {
    this.points.clear();
    this.claimed = false;
    this.gesture = undefined;
    this.animation?.cancel();
    this.animation = undefined;
    this.state = { ...ORIGIN };
    this.viewer.image.style.removeProperty("--photo-local-transform");
    this.viewer.image.style.removeProperty("transform-origin");
    this.stage.removeAttribute("data-photo-zoomed");
    this.updateControls();
  }

  stopAnimation() {
    if (!this.animation) return;
    if (this.animation.playState !== "running" && this.animation.playState !== "pending") return;
    const transform = getComputedStyle(this.viewer.image).transform;
    if (transform === "none") return;
    const matrix = new DOMMatrixReadOnly(transform);
    this.commit({ x: matrix.m41, y: matrix.m42, scale: matrix.m11 });
  }

  setScale(requested, at = this.geometry().center, animate = false) {
    if (this.viewer.isBrowserZoomed()) return;
    this.stopAnimation();
    const scale = clamp(requested, 1, MAX_ZOOM);
    const midpoint = this.geometry().center;
    const factor = scale / this.state.scale;
    this.viewer.cancelImageMotion();
    this.viewer.clearGesturePreview();
    this.commit(
      this.bound({
        scale,
        x: at.x - midpoint.x - (at.x - midpoint.x - this.state.x) * factor,
        y: at.y - midpoint.y - (at.y - midpoint.y - this.state.y) * factor,
      }),
      animate,
    );
  }

  step(direction) {
    this.setScale(this.state.scale * (direction > 0 ? 1.5 : 1 / 1.5), undefined, true);
  }

  toggle(at) {
    this.setScale(this.state.scale > 1 ? 1 : TAP_ZOOM, at, true);
  }

  begin() {
    const [a, b] = this.points.values();
    this.gesture = a
      ? {
          point: b ? center(a, b) : a,
          geometry: this.geometry(),
          distance: b ? Math.max(1, distance(a, b)) : 0,
          initial: { ...this.state },
          pinched: Boolean(b) || Boolean(this.gesture?.pinched),
        }
      : undefined;
  }

  suppressNativePinch = (event) => {
    if ((!this.touchOnly && this.points.size < 2) || this.viewer.isBrowserZoomed()) {
      return;
    }
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
  };

  down = (event) => {
    const viewer = this.viewer;
    if (!viewer.isOpen || viewer.isClosing || viewer.informationOpen || viewer.isBrowserZoomed()) {
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const tactile = event.pointerType === "touch" && this.supportsTouch;
    if (this.state.scale <= 1 && !tactile) return;
    this.points.set(event.pointerId, point(event));
    if (this.points.size < 2 && this.state.scale <= 1 && !this.claimed) return;
    if (!this.claimed) {
      this.stopAnimation();
      viewer.cancelPointerGesture();
      viewer.renderRequest += 1;
      viewer.pendingIndex = undefined;
      viewer.cancelImageMotion();
      viewer.clearGesturePreview();
      this.claimed = true;
    }
    this.begin();
    for (const id of this.points.keys()) {
      try {
        this.stage.setPointerCapture(id);
      } catch {
        // Synthetic events do not own native pointer capture.
      }
    }
    event.stopImmediatePropagation();
  };

  move = (event) => {
    if (!this.points.has(event.pointerId)) return;
    this.points.set(event.pointerId, point(event));
    if (!this.claimed || !this.gesture) return;
    event.stopImmediatePropagation();
    const [a, b] = this.points.values();
    const current = b ? center(a, b) : a;
    const { geometry, initial, point: start, distance: span } = this.gesture;
    const scale =
      b && span ? clamp((initial.scale * distance(a, b)) / span, 1, MAX_ZOOM) : initial.scale;
    const factor = scale / initial.scale;
    this.commit(
      this.bound(
        {
          scale,
          x: current.x - geometry.center.x - (start.x - geometry.center.x - initial.x) * factor,
          y: current.y - geometry.center.y - (start.y - geometry.center.y - initial.y) * factor,
        },
        true,
        geometry,
      ),
      false,
      geometry,
    );
  };

  up = (event) => {
    this.end(event, false);
  };

  cancel = (event) => {
    this.end(event, true);
  };

  end(event, cancelled) {
    if (!this.points.has(event.pointerId)) return;
    this.points.delete(event.pointerId);
    if (!this.claimed) return;
    event.stopImmediatePropagation();
    if (this.points.size) {
      this.begin();
      return;
    }

    const gesture = this.gesture;
    const current = point(event);
    this.claimed = false;
    this.gesture = undefined;
    if (!cancelled && gesture && !gesture.pinched) {
      const dx = current.x - gesture.point.x;
      const dy = current.y - gesture.point.y;
      const edge = this.limits(gesture.initial.scale).x;
      const fromEdge = dx < 0 ? gesture.initial.x <= -edge + 1 : gesture.initial.x >= edge - 1;
      if (
        event.pointerType === "touch" &&
        this.viewer.items.length > 1 &&
        fromEdge &&
        Math.abs(dx) > Math.max(56, Math.abs(dy) * 1.4)
      ) {
        this.reset();
        if (dx < 0) this.viewer.next(false);
        else this.viewer.previous(false);
        return;
      }
      if (event.pointerType === "touch" && distance(current, gesture.point) < 10) {
        this.viewer.handleTap(current, true);
        return;
      }
    }

    this.commit(this.bound(this.state), true);
  }
}
