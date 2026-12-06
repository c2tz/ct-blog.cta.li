import { areSiteAnimationsEnabled } from "../site-motion.js";
import {
  DOUBLE_TAP_DISTANCE,
  DOUBLE_TAP_MS,
  IMAGE_DIALOG_SCRIM_OPACITY,
  DRAG_AXIS_LOCK_DISTANCE,
  DISMISS_DISTANCE,
  DISMISS_VELOCITY,
  SWIPE_DISTANCE,
  SWIPE_DURATION_MS,
  SWIPE_VELOCITY,
  TAP_DISTANCE,
  TAP_DURATION_MS,
  ZOOM_GESTURE_COOLDOWN_MS,
  distanceBetween,
  clamp,
} from "./support.js";

// Skip the release animation only after a sustained run of swipes.
const SWIPE_BURST_GAP_MS = 180;
const SWIPE_BURST_RELEASE_MS = 380;
const SWIPE_SKIP_GAP_MS = 140;
const SWIPE_SKIP_RELEASE_MS = 300;
const MIN_SWIPE_FINISH_MS = 240;

export const withImagePreviewGestures = (Base) =>
  class extends Base {
    handlePointerDown = (event) => {
      if (
        !this.isOpen ||
        this.isClosing ||
        this.informationOpen ||
        (event.pointerType === "mouse" && event.button !== 0)
      ) {
        return;
      }

      // Once the browser owns the zoomed visual viewport, it must also own
      // panning and smart-zoom/double-click gestures. The lightbox only keeps
      // observing that state so gallery navigation stays disabled until 100%.
      this.syncBrowserZoomState();
      // A fresh pointer interaction also releases a missing Safari gestureend
      // when a tiny pinch never crossed the zoom threshold.
      if (event.pointerType === "mouse" || (event.isPrimary && this.activePointers.size === 0)) {
        this.nativeGestureActive = false;
      }
      if (this.isBrowserZoomed()) {
        // Safari can hand a pinch to its compositor without sending gestureend.
        // A fresh mouse press is a new interaction, not part of that pinch.
        if (event.pointerType === "mouse") {
          this.startImagePan(event);
        }
        return;
      }

      if (this.gestureNavigationBlocked()) return;

      this.hideTooltip();
      this.activePointers.add(event.pointerId);
      try {
        this.stage.setPointerCapture(event.pointerId);
      } catch {}

      if (this.activePointers.size > 1) {
        this.touchSwipeBurst = undefined;
        this.hadMultiPointerGesture = true;
        this.pointerGesture = undefined;
        this.releaseGalleryTouchHold();
        this.clearGesturePreview();
        this.stage.removeAttribute("data-image-dragging");
        return;
      }

      this.hadMultiPointerGesture = false;
      const isTouch =
        event.pointerType === "touch" && matchMedia("(hover: none) and (pointer: coarse)").matches;
      const interrupted =
        isTouch && Boolean(this.imageMotionCleanup || this.pendingIndex !== undefined);
      if (interrupted) this.rail.setAttribute("data-touch-hold", "");
      this.pointerGesture = {
        axis: null,
        isTouch,
        localTouch: event.pointerType === "touch" && this.photoZoom.supportsTouch,
        interrupted,
        horizontalOrigin: 0,
        width: this.stage.clientWidth,
        id: event.pointerId,
        time: performance.now(),
        x: event.clientX,
        y: event.clientY,
      };
      this.stage.setAttribute("data-image-dragging", "");
      if (event.pointerType === "mouse" && event.cancelable) event.preventDefault();
    };

    handlePointerMove = (event) => {
      if (!this.activePointers.has(event.pointerId)) return;

      const gesture = this.pointerGesture;
      if (!gesture || gesture.id !== event.pointerId) return;
      if (gesture.kind === "pan") {
        this.moveImagePan(event, gesture);
        return;
      }
      if (this.gestureNavigationBlocked()) {
        this.cancelPointerGesture();
        return;
      }
      const deltaX = event.clientX - gesture.x;
      const deltaY = event.clientY - gesture.y;

      if (!gesture.axis && Math.hypot(deltaX, deltaY) >= DRAG_AXIS_LOCK_DISTANCE) {
        gesture.axis = Math.abs(deltaX) >= Math.abs(deltaY) ? "horizontal" : "vertical";
      }
      if (!gesture.axis) return;

      if (gesture.interrupted && !gesture.tookOver) {
        gesture.tookOver = true;
        if (gesture.axis === "horizontal") {
          // Rebase the drag at the current, already translated photo without
          // ever showing the untransformed frame between gestures.
          gesture.horizontalOrigin =
            this.image.getBoundingClientRect().left - this.stage.getBoundingClientRect().left;
          if (this.pendingIndex !== undefined) {
            this.renderRequest += 1;
            this.pendingIndex = undefined;
          }
          this.cancelImageMotion();
        }
        this.releaseGalleryTouchHold();
      }
      if (event.pointerType === "mouse" && event.cancelable) event.preventDefault();
      if (gesture.axis === "horizontal" && this.items.length > 1) {
        const travel = gesture.width + (gesture.isTouch ? 40 : 0);
        const offset = clamp(deltaX + gesture.horizontalOrigin, -travel, travel);
        if (gesture.isTouch) {
          const now = performance.now();
          const previous = gesture.lastMove;
          gesture.lastMove = {
            offset,
            time: now,
            speed: previous
              ? Math.abs(offset - previous.offset) / Math.max(1, now - previous.time)
              : Math.abs(deltaX) / Math.max(1, now - gesture.time),
          };
          this.showSwipeNeighbor(offset);
        }
        this.applyGesturePreview(offset, 0);
      } else if (gesture.axis === "vertical") {
        gesture.dismissGeometry ??= this.getDismissGeometry();
        const { top, bottom } = gesture.dismissGeometry;
        gesture.reachedDismissEdge =
          deltaY < 0 ? event.clientY <= top + 5 : event.clientY >= bottom - 5;
        this.applyGesturePreview(0, deltaY, gesture.dismissGeometry);
      }
    };

    handlePointerUp = (event) => {
      const gesture = this.pointerGesture;
      const wasMultiPointer = this.hadMultiPointerGesture || this.activePointers.size > 1;
      const pointer = { x: event.clientX, y: event.clientY };

      this.activePointers.delete(event.pointerId);
      if (this.activePointers.size === 0) this.releaseGalleryTouchHold();
      try {
        this.stage.releasePointerCapture(event.pointerId);
      } catch {}

      if (wasMultiPointer) {
        if (this.activePointers.size === 0) {
          this.hadMultiPointerGesture = false;
          this.pointerGesture = undefined;
          this.stage.removeAttribute("data-image-dragging");
        }
        return;
      }

      this.pointerGesture = undefined;
      this.stage.removeAttribute("data-image-dragging");
      if (!gesture || gesture.id !== event.pointerId || gesture.kind === "pan") return;
      // A finger that only rested on an in-flight transition resumes it.
      if (gesture.interrupted && !gesture.tookOver) {
        this.touchSwipeBurst = undefined;
        return;
      }
      if (this.gestureNavigationBlocked()) {
        this.clearGesturePreview();
        return;
      }

      const deltaX = event.clientX - gesture.x;
      const deltaY = event.clientY - gesture.y;
      const now = performance.now();
      const elapsed = Math.max(1, now - gesture.time);

      const axis =
        gesture.axis ??
        (Math.hypot(deltaX, deltaY) >= DRAG_AXIS_LOCK_DISTANCE
          ? Math.abs(deltaX) >= Math.abs(deltaY)
            ? "horizontal"
            : "vertical"
          : null);
      const horizontalSwipe =
        axis === "horizontal" &&
        this.items.length > 1 &&
        (Math.abs(deltaX) > SWIPE_DISTANCE ||
          (elapsed <= SWIPE_DURATION_MS &&
            Math.abs(deltaX) > TAP_DISTANCE * 2 &&
            Math.abs(deltaX) / elapsed > SWIPE_VELOCITY));

      if (horizontalSwipe) {
        const offset = gesture.isTouch ? this.gestureOffsetX : 0;
        const direction = Math.sign(deltaX);
        let animate = true;
        let continuesBurst = false;
        if (gesture.isTouch) {
          const previous = this.touchSwipeBurst;
          continuesBurst =
            previous?.direction === direction &&
            gesture.time - previous.releasedAt <= SWIPE_BURST_GAP_MS &&
            now - previous.releasedAt <= SWIPE_BURST_RELEASE_MS;
          animate = !(
            continuesBurst &&
            gesture.time - previous.releasedAt <= SWIPE_SKIP_GAP_MS &&
            now - previous.releasedAt <= SWIPE_SKIP_RELEASE_MS
          );
          this.touchSwipeBurst = { direction, releasedAt: now };
        }
        // A follow-up in the same direction can commit from its rebased offset.
        if (!continuesBurst && gesture.horizontalOrigin && Math.sign(offset) !== direction) {
          this.settleGesturePreview();
          return;
        }

        // Keep the dragged frame until the replacement is decoded. Snapping
        // back here before swapping was visible even with animations off.
        const move = gesture.lastMove;
        const speed = move && now - move.time < 100 ? move.speed : 0;
        const swipe =
          continuesBurst || (offset && Math.sign(offset) === direction)
            ? {
                offset,
                duration: Math.round(clamp(800 - 100 * speed, MIN_SWIPE_FINISH_MS, 800)),
              }
            : undefined;
        if (!swipe) this.clearGesturePreview();
        if (deltaX < 0) this.next(animate, swipe);
        else this.previous(animate, swipe);
        return;
      }

      if (gesture.isTouch) this.touchSwipeBurst = undefined;
      const verticalDismiss =
        axis === "vertical" &&
        (Math.abs(deltaY) > DISMISS_DISTANCE ||
          (Math.abs(deltaY) > TAP_DISTANCE * 4 && Math.abs(deltaY) / elapsed > DISMISS_VELOCITY));
      if (verticalDismiss) {
        const geometry = gesture.dismissGeometry ?? this.getDismissGeometry();
        this.applyGesturePreview(0, deltaY, geometry);
        this.finishVerticalSwipe(deltaY);
        return;
      }

      if (
        elapsed <= TAP_DURATION_MS &&
        Math.abs(deltaX) <= TAP_DISTANCE &&
        Math.abs(deltaY) <= TAP_DISTANCE
      ) {
        this.clearGesturePreview();
        this.handleTap(pointer, gesture.localTouch);
      } else {
        this.settleGesturePreview();
      }
    };

    handlePointerCancel = (event) => {
      // pointerup already finishes the gesture. Its subsequent lost capture
      // must not settle the image or restore the scrim during dismissal.
      if (!this.activePointers.delete(event.pointerId) || this.isClosing) return;
      if (this.activePointers.size > 0) return;

      this.releaseGalleryTouchHold();
      this.touchSwipeBurst = undefined;
      this.hadMultiPointerGesture = false;
      const gesture = this.pointerGesture;
      const resume = gesture?.interrupted && !gesture?.tookOver;
      this.pointerGesture = undefined;
      this.stage.removeAttribute("data-image-dragging");
      // A deliberate swipe can lose capture at the browser edge. Finish the
      // fade from its current opacity; ordinary mid-drag cancellations still settle.
      if (
        gesture?.axis === "vertical" &&
        gesture.reachedDismissEdge &&
        Math.abs(this.gestureOffsetY) >= DISMISS_DISTANCE &&
        !this.gestureNavigationBlocked()
      ) {
        this.finishVerticalSwipe(this.gestureOffsetY);
        return;
      }
      if (!resume) this.settleGesturePreview();
    };

    releaseGalleryTouchHold() {
      this.rail.removeAttribute("data-touch-hold");
      const release = this.releaseHeldDecode;
      this.releaseHeldDecode = undefined;
      release?.();
    }

    handleNativeGestureStart = () => {
      if (!this.isOpen) return;

      this.nativeGestureActive = true;
      this.renderRequest += 1;
      this.cancelPointerGesture();
      this.cancelImageMotion();
      this.clearGesturePreview();
      this.clearTapTimer();
      this.lastTap = undefined;
    };

    handleNativeGestureEnd = () => {
      if (!this.isOpen) return;

      this.nativeGestureActive = false;
      this.zoomGestureCooldownUntil = performance.now() + ZOOM_GESTURE_COOLDOWN_MS;
      requestAnimationFrame(this.handleViewportChange);
      window.setTimeout(this.handleViewportChange, ZOOM_GESTURE_COOLDOWN_MS);
    };

    handleWheel = (event) => {
      if (!this.isOpen || this.isClosing || this.informationOpen || !event.ctrlKey) return;

      requestAnimationFrame(this.handleViewportChange);
      window.setTimeout(this.handleViewportChange, 120);
    };

    handleImageLoad = () => {
      if (this.informationOpen) this.updateInformation();
    };

    handleFullscreenChange = () => {
      const active = Boolean(this.getFullscreenElement()) || this.fullscreenFallback;
      this.setFullscreenLayout(active);
      requestAnimationFrame(this.handleViewportChange);
    };

    gestureNavigationBlocked() {
      return (
        this.nativeGestureActive ||
        this.isBrowserZoomed() ||
        performance.now() < this.zoomGestureCooldownUntil
      );
    }

    getDismissGeometry() {
      const { top, bottom, height } = this.stage.getBoundingClientRect();
      return { top, bottom, fadeDistance: Math.max(DISMISS_DISTANCE, height / 2 - 5) };
    }

    finishVerticalSwipe(deltaY) {
      this.swipeDismissActive = true;
      this.swipeDismissScrimOpacity = this.gestureScrimOpacity ?? IMAGE_DIALOG_SCRIM_OPACITY;
      this.requestClose(deltaY < 0 ? "swipe-up" : "swipe-down");
    }

    applyViewTransform(dismissGeometry) {
      if (this.isBrowserZoomed()) {
        this.image.style.removeProperty("opacity");
        this.image.style.removeProperty("transform");
        this.clearGestureScrim();
        return;
      }

      const x = this.gestureOffsetX;
      const y = this.gestureOffsetY;
      const transformed = Math.abs(x) > 0.1 || Math.abs(y) > 0.1;

      if (transformed) {
        this.image.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      } else {
        this.image.style.removeProperty("transform");
      }

      const distance = Math.hypot(this.gestureOffsetX, this.gestureOffsetY);
      if (distance > 0.1) {
        const verticalGesture = Math.abs(this.gestureOffsetY) > Math.abs(this.gestureOffsetX);
        if (verticalGesture) {
          const { fadeDistance } = dismissGeometry ?? this.getDismissGeometry();
          const progress = clamp(Math.abs(this.gestureOffsetY) / fadeDistance, 0, 1);

          if (progress > 0) {
            const imageOpacity = 1 - progress;
            const scrimOpacity = IMAGE_DIALOG_SCRIM_OPACITY * imageOpacity;
            this.image.style.opacity = String(imageOpacity);
            this.gestureScrimOpacity = scrimOpacity;
            this.setGestureScrimOpacity(scrimOpacity);
          } else {
            this.image.style.removeProperty("opacity");
            this.clearGestureScrim();
          }
        } else {
          this.image.style.removeProperty("opacity");
        }
      } else {
        this.image.style.removeProperty("opacity");
        // An exact return to the drag origin may leave no settling animation
        // to restore the scrim. Preserve only an explicitly running settle.
        if (!this.image.classList.contains("is-gesture-settling")) this.clearGestureScrim();
      }
    }

    showSwipeNeighbor(offset) {
      if (!offset) {
        this.clearSwipeNeighbor();
        return;
      }

      const direction = offset < 0 ? 1 : -1;
      const index = (this.currentIndex + direction + this.items.length) % this.items.length;
      const item = this.items[index];
      const neighbor =
        this.swipeNeighbor?.src === item.src
          ? this.swipeNeighbor
          : (this.preloadedGalleryNeighbors?.get(item.src) ?? new Image());
      if (this.swipeNeighbor !== neighbor) {
        this.clearSwipeNeighbor();
        neighbor.className = "site-image-dialog-image site-image-dialog-image--swipe-neighbor";
        neighbor.alt = "";
        neighbor.setAttribute("aria-hidden", "true");
        neighbor.draggable = false;
        if (!neighbor.hasAttribute("src")) neighbor.src = item.src;
        this.rail.append(neighbor);
        this.swipeNeighbor = neighbor;
      }
      const operator = direction > 0 ? "+" : "-";
      neighbor.style.left = `calc(${direction * 100}% ${operator} var(--image-gallery-gap))`;
      neighbor.style.transform = `translate3d(${offset}px, 0, 0)`;
    }

    clearSwipeNeighbor() {
      this.swipeNeighbor?.remove();
      this.swipeNeighbor?.classList.remove("is-gesture-settling");
      this.swipeNeighbor = undefined;
    }

    applyGesturePreview(x, y, dismissGeometry) {
      this.gestureOffsetX = x;
      this.gestureOffsetY = y;
      this.applyViewTransform(dismissGeometry);
    }

    getDialogScrim() {
      return this.dialog.shadowRoot?.querySelector(".scrim");
    }

    setGestureScrimOpacity(opacity, settling = false) {
      const scrim = this.getDialogScrim();
      if (!(scrim instanceof HTMLElement)) return;

      // A drag may begin before the opening fade completes. It takes ownership
      // of opacity immediately instead of competing with a filling animation.
      scrim.getAnimations().forEach((animation) => animation.cancel());
      scrim.style.transition = settling ? "opacity 180ms cubic-bezier(0.2, 0, 0, 1)" : "none";
      scrim.style.opacity = String(opacity);
    }

    clearGestureScrim() {
      const scrim = this.getDialogScrim();
      if (scrim instanceof HTMLElement) {
        scrim.getAnimations().forEach((animation) => animation.cancel());
        // Material renders its scrim outside the native top layer. Keep page
        // controls (including consent and scroll-to-top) beneath this backdrop.
        scrim.style.zIndex = "10001";
        scrim.style.opacity = String(IMAGE_DIALOG_SCRIM_OPACITY);
        scrim.style.removeProperty("transition");
      }
      this.gestureScrimOpacity = undefined;
    }

    clearGesturePreview() {
      if (this.gestureSettleTimer) window.clearTimeout(this.gestureSettleTimer);
      this.gestureSettleTimer = undefined;
      this.image.classList.remove("is-gesture-settling");
      this.clearSwipeNeighbor();
      this.gestureOffsetX = 0;
      this.gestureOffsetY = 0;
      this.applyViewTransform();
      this.clearGestureScrim();
    }

    settleGesturePreview() {
      if (Math.abs(this.gestureOffsetX) <= 0.1 && Math.abs(this.gestureOffsetY) <= 0.1) return;

      if (this.gestureSettleTimer) window.clearTimeout(this.gestureSettleTimer);
      const restoreScrim = this.gestureScrimOpacity !== undefined;
      if (!areSiteAnimationsEnabled()) {
        this.clearGesturePreview();
        return;
      }
      this.image.classList.add("is-gesture-settling");
      this.swipeNeighbor?.classList.add("is-gesture-settling");
      this.swipeNeighbor?.style.removeProperty("transform");
      if (restoreScrim) this.setGestureScrimOpacity(IMAGE_DIALOG_SCRIM_OPACITY, true);
      this.gestureOffsetX = 0;
      this.gestureOffsetY = 0;
      this.applyViewTransform();
      this.gestureSettleTimer = window.setTimeout(() => {
        this.gestureSettleTimer = undefined;
        this.image.classList.remove("is-gesture-settling");
        this.clearSwipeNeighbor();
        if (restoreScrim) this.clearGestureScrim();
      }, 200);
    }

    resetView() {
      this.photoZoom?.reset();
      if (this.gestureSettleTimer) window.clearTimeout(this.gestureSettleTimer);
      this.gestureSettleTimer = undefined;
      this.clearSwipeNeighbor();
      this.gestureOffsetX = 0;
      this.gestureOffsetY = 0;
      this.resetZoomViewport();
      this.swipeDismissActive = false;
      this.swipeDismissScrimOpacity = undefined;
      this.image.classList.remove("is-gesture-settling");
      this.image.style.removeProperty("opacity");
      this.image.style.removeProperty("transform");
      this.stage.removeAttribute("data-image-dragging");
      this.clearGestureScrim();
      this.syncBrowserZoomState();
    }

    cancelPointerGesture() {
      for (const pointerId of this.activePointers) {
        try {
          if (this.stage.hasPointerCapture(pointerId)) this.stage.releasePointerCapture(pointerId);
        } catch {}
      }
      this.activePointers.clear();
      this.releaseGalleryTouchHold();
      this.hadMultiPointerGesture = false;
      this.pointerGesture = undefined;
      this.stage.removeAttribute("data-image-dragging");
    }

    handleDoubleClick = () => {
      if (!this.isOpen || this.isClosing || this.informationOpen) return;

      // Do not cancel the event: Safari smart zoom and every other browser's
      // native double-click/tap policy remain authoritative.
      this.setControlsVisible(true);
    };

    handleTap(pointer, touch = false) {
      const now = Date.now();
      const lastTap = this.lastTap;

      if (
        lastTap &&
        now - lastTap.time <= DOUBLE_TAP_MS &&
        distanceBetween(lastTap, pointer) <= DOUBLE_TAP_DISTANCE
      ) {
        this.clearTapTimer();
        this.lastTap = undefined;
        if (touch) this.photoZoom.toggle(pointer);
        this.setControlsVisible(true);
        return;
      }

      this.lastTap = { ...pointer, time: now };
      this.clearTapTimer();
      this.setControlsVisible(!this.controlsVisible);
      this.tapTimer = window.setTimeout(() => {
        this.lastTap = undefined;
        this.tapTimer = undefined;
      }, DOUBLE_TAP_MS);
    }

    setControlsVisible(visible, closing = false) {
      if (!visible) {
        this.focusRequest += 1;
        this.pendingTabFocus = undefined;
        // A hidden toolbar cannot retain keyboard focus. Keep it inside the
        // modal so the photo still receives gallery keys without showing UI.
        if (!closing && this.dialog.open) this.stage.focus({ preventScroll: true });
      }
      this.controlsVisible = visible;
      // Preserve the current photo fit during the dialog's closing animation.
      if (!closing) this.shell.toggleAttribute("data-image-controls-hidden", !visible);
      this.toolbar.classList.toggle("is-hidden", !visible);
      this.toolbar.classList.toggle("is-closing", closing);
      this.filmstrip.toggleAttribute("inert", !visible);
      this.arrows.toggleAttribute("inert", !visible);
      this.toolbar.toggleAttribute("inert", !visible);
      this.photoZoom?.controls.toggleAttribute("inert", !visible);
      if (visible) this.toolbar.removeAttribute("aria-hidden");
      else this.toolbar.setAttribute("aria-hidden", "true");
    }

    clearTapTimer() {
      if (this.tapTimer) window.clearTimeout(this.tapTimer);
      this.tapTimer = undefined;
    }
  };
