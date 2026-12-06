import {
  GALLERY_ARROW_REPEAT_MS,
  GALLERY_MOTION_DURATION_MS,
  fileNameFromURL,
  decodeImageSource,
} from "./support.js";
import { areSiteAnimationsEnabled } from "../site-motion.js";
import {
  imagePreviewCandidateFromEvent,
  isImagePreviewCandidate,
} from "../image-preview-candidates.js";

const waitForNextRender = () =>
  new Promise((resolve) => {
    // A timer alone may run before WebKit commits the current input/layout
    // update. Resume in a task after a rendering opportunity instead.
    requestAnimationFrame(() => window.setTimeout(resolve));
  });

export const withImagePreviewGallery = (Base) =>
  class extends Base {
    getDialogImage(event) {
      return imagePreviewCandidateFromEvent(event);
    }

    async open(sourceImage, { restoreFocus = false } = {}) {
      if (this.isOpen || this.dialog.open) return;

      const encodedThumbnails = sourceImage.closest("[data-image-thumbnail-sources]")?.dataset
        .imageThumbnailSources;
      const thumbnailSources = encodedThumbnails ? JSON.parse(encodedThumbnails) : {};
      const selectedItem = this.getImagePreviewItem(sourceImage, thumbnailSources);
      if (!selectedItem) return;

      this.items = this.getImagePreviewCandidates(sourceImage)
        .map((image) => this.getImagePreviewItem(image, thumbnailSources))
        .filter(Boolean);
      if (!this.items.length) this.items = [selectedItem];
      this.currentIndex = Math.max(
        0,
        this.items.findIndex((item) => item.src === selectedItem.src),
      );
      this.pendingIndex = undefined;
      this.galleryArrowClickTimes = {};
      this.touchSwipeBurst = undefined;
      this.clearGalleryArrowProximity();
      this.arrows.removeAttribute("data-keyboard-focus");
      this.browserZoomed = false;
      this.resetToolbarPosition();
      const richTooltip = sourceImage.closest("[data-site-rich-tooltip][id]");
      const richTooltipTrigger = richTooltip
        ? [...document.querySelectorAll("[data-rich-tooltip-trigger]")].find(
            (trigger) => trigger.dataset.richTooltipTrigger === richTooltip.id,
          )
        : null;
      const richTooltipWasOpen = Boolean(richTooltip?.matches(":popover-open"));
      this.triggerImage = restoreFocus && richTooltipTrigger ? richTooltipTrigger : sourceImage;
      this.restoreTriggerFocus = restoreFocus;
      this.isOpen = true;
      this.isClosing = false;
      if (richTooltipWasOpen) {
        // Let WebKit finish rendering the trusted activation before removing
        // the clicked popover or changing the page layout.
        await waitForNextRender();
        if (!this.isOpen || this.isClosing || !this.dialog.isConnected) {
          this.finishClose();
          return;
        }
      }
      this.finishInformationClose(false);
      this.buildFilmstrip();
      this.setControlsVisible(true);
      await this.renderCurrent();
      // Release focus before hiding its popover. WebKit can stall between
      // top-layer updates when a focused descendant becomes hidden.
      if (richTooltipWasOpen) sourceImage.blur();
      this.hideTooltip(
        richTooltipTrigger && restoreFocus ? { suppressNextFocus: true } : undefined,
      );
      if (richTooltipWasOpen) {
        // Let top-layer removal render before locking the root and promoting
        // the Material dialog to a modal. Separate timers can share a frame.
        await waitForNextRender();
        if (!this.isOpen || this.isClosing || !this.dialog.isConnected) {
          this.finishClose();
          return;
        }
      }

      // Preserve the popover's scrolling context until its top-layer removal
      // has settled. Locking the root first can stall WebKit during that removal.
      this.lockPageScroll();
      this.syncBrowserZoomState();
      const openingFocusAnchor = this.createOpeningFocusAnchor();
      try {
        const focusRequestBeforeShow = this.focusRequest;
        // Back must close the preview as soon as it becomes visible, including
        // while its opening animation or the information dialog is running.
        this.pushHistoryEntry();
        await this.dialog.show();
        if (this.isOpen && !this.isClosing && !this.dialog.open) {
          this.requestClose("open-cancelled");
          return;
        }
        if (this.isOpen && !this.isClosing && this.dialog.open) {
          this.revealActiveThumbnail();
          // Do not overwrite a Tab move made while the opening animation was
          // still resolving. The Material dialog's autofocus already covers
          // the default close-button target during that interval.
          if (this.focusRequest === focusRequestBeforeShow) {
            this.focusControl(this.closeButton);
          }
        }
      } catch {
        this.requestClose("open-failed");
      } finally {
        openingFocusAnchor?.remove();
      }
    }

    getImagePreviewCandidates(activeImage) {
      const container =
        activeImage.closest("[data-site-rich-tooltip]") ??
        activeImage.closest(".site-prose") ??
        document;
      const images = [...container.querySelectorAll("img")].filter(isImagePreviewCandidate);

      return images.length ? images : [activeImage];
    }

    getImagePreviewItem(image, thumbnailSources) {
      const src = image.currentSrc || image.src;
      if (!src) return null;
      const fallbackSource = new URL(image.src, document.baseURI);

      return {
        alt: image.alt,
        createdAt: image.dataset.imageCreatedAt,
        height: image.naturalHeight || this.getNumericAttribute(image, "height"),
        label: this.getImageLabel(image, src),
        lastModified: image.dataset.imageModifiedAt,
        src,
        thumbnailSrc: thumbnailSources[fallbackSource.pathname + fallbackSource.search],
        width: image.naturalWidth || this.getNumericAttribute(image, "width"),
      };
    }

    getImageLabel(image, src) {
      return (
        image.alt.trim() ||
        image
          .getAttribute("aria-label")
          ?.replace(/^Agrandir l['’]image\s*:\s*/i, "")
          .trim() ||
        image.title.trim() ||
        fileNameFromURL(src)
      );
    }

    getNumericAttribute(image, attribute) {
      const value = Number.parseInt(image.getAttribute(attribute) ?? "", 10);
      return Number.isFinite(value) && value > 0 ? value : undefined;
    }

    buildFilmstrip() {
      const hasGallery = this.items.length > 1;
      this.resetFilmstripInteraction();
      this.cancelThumbnailTransitions();
      this.filmstrip.hidden = !hasGallery;
      this.arrows.hidden = !hasGallery;
      this.shell.toggleAttribute("data-image-gallery", hasGallery);
      this.stage.style.setProperty("--image-gallery-duration", `${GALLERY_MOTION_DURATION_MS}ms`);
      this.activeThumbnail = undefined;
      const buttons = hasGallery
        ? this.items.map((item, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.dataset.imageThumbnail = String(index);
            button.setAttribute("aria-label", `Image ${index + 1} : ${item.label}`);
            button.tabIndex = -1;
            const aspectRatio = (item.width || 1) / (item.height || 1);
            button.style.setProperty(
              "--gallery-tile-ratio",
              String(Math.min(2.5, Math.max(0.5, aspectRatio))),
            );
            const thumbnail = document.createElement("img");
            thumbnail.alt = "";
            thumbnail.loading = "lazy";
            thumbnail.decoding = "async";
            thumbnail.draggable = false;
            thumbnail.fetchPriority = "low";
            thumbnail.src = item.thumbnailSrc || item.src;
            button.append(thumbnail);
            return button;
          })
        : [];
      this.filmstrip.replaceChildren(...buttons);
    }

    handleThumbnailClick = (event) => {
      if (this.suppressFilmstripClick) {
        this.suppressFilmstripClick = false;
        return;
      }
      const button = event.target.closest("button[data-image-thumbnail]");
      if (!button || this.informationOpen) return;

      this.resetFilmstripInteraction();
      const index = Number(button.dataset.imageThumbnail);
      const reference = this.queuedGalleryMove?.index ?? this.pendingIndex ?? this.currentIndex;
      if (index !== reference) this.goTo(index, index > reference ? "next" : "previous");
    };

    syncActiveThumbnail() {
      const button = this.filmstrip.children[this.currentIndex];
      if (!button) return;
      const previous = this.activeThumbnail;
      const before = previous && previous !== button ? this.captureThumbnailFrames() : new Map();
      this.cancelThumbnailTransitions();
      const transferFocus = this.filmstrip.contains(document.activeElement);
      if (previous && previous !== button) {
        previous.removeAttribute("aria-current");
        previous.tabIndex = -1;
      }
      this.activeThumbnail = button;
      button.tabIndex = 0;
      button.setAttribute("aria-current", "true");
      if (transferFocus) button.focus({ preventScroll: true });
      this.revealActiveThumbnail();
      this.animateThumbnailFrames(before);
    }

    captureThumbnailFrames() {
      const before = new Map();
      if (!this.dialog.open || !this.filmstrip.clientWidth || !areSiteAnimationsEnabled()) {
        return before;
      }
      const bounds = this.filmstrip.getBoundingClientRect();
      for (const tile of this.filmstrip.children) {
        const image = tile.firstElementChild;
        const frame = image.getBoundingClientRect();
        if (frame.right >= bounds.left - 100 && frame.left <= bounds.right + 100) {
          before.set(tile, frame);
        }
      }
      return before;
    }

    animateThumbnailFrames(before) {
      if (!before.size) return;
      // Apply the final layout first. Use the same timeline for the crop
      // widening and the neighboring tiles to avoid a second scrolling easing.
      const options = { duration: 300, easing: "ease" };
      const transitions = [];
      const changes = [...before].map(([tile, frame]) => {
        const image = tile.firstElementChild;
        const finalFrame = image.getBoundingClientRect();
        const shift = (frame.left + frame.right - finalFrame.left - finalFrame.right) / 2;
        return { tile, image, shift, previousWidth: frame.width, width: finalFrame.width };
      });
      for (const { tile, image, shift, previousWidth, width } of changes) {
        if (Math.abs(shift) > 0.5) {
          transitions.push(
            tile.animate([{ transform: `translateX(${shift}px)` }, { transform: "none" }], options),
          );
        }
        if (Math.abs(previousWidth - width) > 0.5) {
          transitions.push(
            image.animate([{ width: `${previousWidth}px` }, { width: `${width}px` }], options),
          );
        }
      }
      this.thumbnailTransitions = transitions;
    }

    cancelThumbnailTransitions() {
      for (const transition of this.thumbnailTransitions ?? []) transition.cancel();
      this.thumbnailTransitions = [];
    }

    revealActiveThumbnail() {
      if (!this.activeThumbnail || !this.filmstrip.clientWidth) return;
      const style = getComputedStyle(this.filmstrip);
      const width = Number.parseFloat(style.getPropertyValue("--gallery-tile-width"));
      const height = Number.parseFloat(style.getPropertyValue("--gallery-tile-height"));
      const spacing = Number.parseFloat(style.getPropertyValue("--gallery-tile-spacing"));
      const selectedSpace = Number.parseFloat(style.getPropertyValue("--gallery-selected-space"));
      const ratio =
        Number(this.activeThumbnail.style.getPropertyValue("--gallery-tile-ratio")) || 1;
      const left =
        this.currentIndex * (width + spacing) +
        spacing +
        selectedSpace +
        (height * ratio - width) / 2;
      if (!Number.isFinite(left)) return;
      this.filmstrip.scrollLeft = left;
    }

    handleFilmstripWheel = (event) => {
      if (!this.isOpen || this.informationOpen || event.ctrlKey || event.metaKey) return;

      // Preserve the browser's horizontal trackpad scrolling and its inertia.
      // Only a predominantly vertical wheel gesture needs to be redirected.
      const mode = event.deltaMode;
      if (!event.deltaX && !event.deltaY) return;
      this.startFilmstripScroll();
      if (event.shiftKey || !event.cancelable || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
        return;
      }
      event.preventDefault();
      const multiplier = mode === 1 ? 16 : mode === 2 ? this.filmstrip.clientWidth : 1;
      this.filmstrip.scrollLeft += event.deltaY * multiplier;
    };

    handleFilmstripPointerDown = (event) => {
      this.suppressFilmstripClick = false;
      if (event.pointerType === "touch") {
        this.startFilmstripScroll();
        return;
      }
      if (event.button !== 0) return;
      this.filmstripDrag = {
        pointerId: event.pointerId,
        start: event.clientX,
        scroll: this.filmstrip.scrollLeft,
      };
    };

    handleFilmstripPointerMove = (event) => {
      const drag = this.filmstripDrag;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const delta = event.clientX - drag.start;
      if (!drag.moved && Math.abs(delta) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        this.suppressFilmstripClick = true;
        this.filmstrip.setPointerCapture(event.pointerId);
        this.filmstrip.setAttribute("data-dragging", "");
      }
      event.preventDefault();
      this.startFilmstripScroll();
      this.filmstrip.scrollLeft = drag.scroll - delta;
    };

    handleFilmstripPointerEnd = (event) => {
      if (event.pointerId === this.filmstripDrag?.pointerId) {
        this.filmstripDrag = undefined;
        this.filmstrip.removeAttribute("data-dragging");
      }
      if (this.filmstripScrolling) this.scheduleFilmstripScrollEnd();
    };

    startFilmstripScroll() {
      this.filmstripScrolling = true;
      this.filmstripFinishAfterDecode = false;
      this.scheduleFilmstripScrollEnd();
    }

    handleFilmstripScroll = () => {
      if (!this.filmstripScrolling) return;
      if (!this.filmstripScrollFrame) {
        this.filmstripScrollFrame = requestAnimationFrame(() => {
          this.filmstripScrollFrame = undefined;
          this.updateFilmstripPreview();
        });
      }
      this.scheduleFilmstripScrollEnd();
    };

    findCenteredThumbnail() {
      const tiles = this.filmstrip.children;
      if (!tiles.length) return undefined;
      const viewport = this.filmstrip.getBoundingClientRect();
      const center = viewport.left + viewport.width / 2;
      const distanceFromCenter = (index) => {
        const rect = tiles[index].getBoundingClientRect();
        return rect.left + rect.width / 2 - center;
      };
      // The tiles are ordered horizontally. Look up the two neighbors of the
      // center without measuring every gallery item on every scroll frame.
      let left = 0;
      let right = tiles.length - 1;
      while (left < right) {
        const middle = Math.floor((left + right) / 2);
        if (distanceFromCenter(middle) < 0) left = middle + 1;
        else right = middle;
      }
      if (left > 0 && Math.abs(distanceFromCenter(left - 1)) < Math.abs(distanceFromCenter(left))) {
        return left - 1;
      }
      return left;
    }

    updateFilmstripPreview() {
      if (
        !this.isOpen ||
        this.isClosing ||
        this.informationOpen ||
        this.gestureNavigationBlocked()
      ) {
        return;
      }
      const index = this.findCenteredThumbnail();
      if (index === undefined || index === this.pendingIndex) return;
      if (index === this.currentIndex) {
        if (this.pendingIndex !== undefined) {
          this.renderRequest += 1;
          this.pendingIndex = undefined;
        }
        return;
      }
      this.pendingIndex = index;
      void this.renderCurrent(index > this.currentIndex ? "next" : "previous", index, false, true);
    }

    scheduleFilmstripScrollEnd() {
      window.clearTimeout(this.filmstripScrollTimer);
      this.filmstripScrollTimer = window.setTimeout(() => {
        if (this.filmstripDrag?.moved) return;
        this.updateFilmstripPreview();
        if (this.pendingIndex === undefined) this.finishFilmstripScroll();
        else this.filmstripFinishAfterDecode = true;
      }, 150);
    }

    finishFilmstripScroll() {
      this.resetFilmstripInteraction(false);
      if (!this.isOpen || this.isClosing || !this.items[this.currentIndex]) return;
      if (this.activeThumbnail !== this.filmstrip.children[this.currentIndex]) {
        this.syncActiveThumbnail();
      }
      void this.prepareShareFile(this.items[this.currentIndex]);
      this.preloadAdjacentImages();
    }

    resetFilmstripInteraction(resetClick = true) {
      window.clearTimeout(this.filmstripScrollTimer);
      if (this.filmstripScrollFrame) cancelAnimationFrame(this.filmstripScrollFrame);
      this.filmstripScrollFrame = undefined;
      this.filmstripScrolling = false;
      this.filmstripFinishAfterDecode = false;
      this.filmstripDrag = undefined;
      if (resetClick) this.suppressFilmstripClick = false;
      this.filmstrip.removeAttribute("data-dragging");
    }

    async renderCurrent(
      motion,
      index = this.currentIndex,
      animate = true,
      fromFilmstrip = false,
      swipe,
    ) {
      const swipeOffset = swipe?.offset ?? 0;
      const duration = swipe?.duration ?? GALLERY_MOTION_DURATION_MS;
      const normalizedIndex = ((index % this.items.length) + this.items.length) % this.items.length;
      const item = this.items[normalizedIndex];
      if (!item) return;
      const request = ++this.renderRequest;

      const neighbor = swipe ? this.swipeNeighbor : undefined;
      const readyNeighbor =
        neighbor?.src === item.src && neighbor.complete && neighbor.naturalWidth > 0;
      // The visible neighbor is already loaded. Move it into place instead of
      // decoding a second image while the released gesture waits on screen.
      const preparedImage = readyNeighbor
        ? neighbor
        : motion
          ? await decodeImageSource(item.src)
          : null;
      if (motion && !preparedImage) {
        if (request === this.renderRequest) {
          this.pendingIndex = undefined;
          if (swipeOffset) this.settleGesturePreview();
          if (fromFilmstrip && this.filmstripFinishAfterDecode) this.finishFilmstripScroll();
        }
        return;
      }
      if (request === this.renderRequest && this.rail.hasAttribute("data-touch-hold")) {
        await new Promise((resolve) => {
          this.releaseHeldDecode = resolve;
        });
      }
      if (
        request !== this.renderRequest ||
        !this.isOpen ||
        this.isClosing ||
        (fromFilmstrip && !this.filmstripScrolling) ||
        (motion && this.gestureNavigationBlocked())
      ) {
        if (request === this.renderRequest) {
          this.pendingIndex = undefined;
          if (swipeOffset) this.clearGesturePreview();
        }
        return;
      }

      this.cancelImageMotion();
      this.resetView(preparedImage);
      if (!animate || !areSiteAnimationsEnabled()) motion = undefined;
      if (!this.image.hasAttribute("src")) motion = undefined;
      if (preparedImage) this.installPreparedImage(preparedImage, Boolean(motion));
      this.currentIndex = normalizedIndex;
      this.pendingIndex = undefined;
      if (!fromFilmstrip) this.syncActiveThumbnail();
      if (!preparedImage) this.image.src = item.src;
      this.image.alt = item.alt || item.label;
      this.dialog.setAttribute("aria-label", `Aperçu de l’image : ${item.label}`);
      this.setOptionalNumericAttribute(this.image, "width", item.width);
      this.setOptionalNumericAttribute(this.image, "height", item.height);
      this.status.textContent = `Image ${this.currentIndex + 1} sur ${this.items.length} : ${item.label}`;
      if (this.informationOpen) this.updateInformation();

      if (motion) {
        if (swipe) {
          this.preloadAdjacentImages();
          this.rail.style.setProperty("--image-gallery-duration", `${duration}ms`);
          this.rail.style.setProperty("--image-gallery-easing", swipe.easing ?? "ease-out");
          this.rail.style.setProperty("--image-swipe-offset", `${swipeOffset}px`);
          this.rail.style.transform = `translateX(${swipeOffset}px)`;
          // Keep the incoming photo visible at the exact dragged position
          // while waiting for the frame that starts the release animation.
          const entry =
            motion === "next"
              ? "calc(100% + var(--image-gallery-gap))"
              : "calc(-100% - var(--image-gallery-gap))";
          this.image.style.left = entry;
          this.image.style.right = "auto";
          this.image.classList.remove("is-awaiting-motion");
        }
        const expectedAnimationName = `site-image-dialog-slide-${motion}`;
        let startMotionTimer;
        let motionStarted = false;
        let motionStartedAt;
        const settleResources = () => {
          void this.prepareShareFile(item);
          this.preloadAdjacentImages();
        };
        const finishMotion = (completed = false) => {
          if (this.imageMotionCleanup !== finishMotion) return;
          if (this.imageMotionFrame) cancelAnimationFrame(this.imageMotionFrame);
          this.imageMotionFrame = undefined;
          if (startMotionTimer) window.clearTimeout(startMotionTimer);
          startMotionTimer = undefined;
          this.rail.removeEventListener("animationend", handleAnimationEnd);
          if (this.imageMotionTimer) window.clearTimeout(this.imageMotionTimer);
          this.image.classList.remove("is-awaiting-motion");
          this.image.style.removeProperty("left");
          this.image.style.removeProperty("right");
          this.rail.removeAttribute("data-direction");
          this.rail.style.removeProperty("--image-gallery-duration");
          this.rail.style.removeProperty("--image-gallery-easing");
          this.rail.style.removeProperty("--image-swipe-offset");
          this.rail.style.removeProperty("transform");
          const outgoing = this.outgoingImage;
          if (outgoing && this.preloadedGalleryNeighbors?.get(outgoing.src) === outgoing) {
            outgoing.className = "site-image-dialog-image site-image-dialog-image--swipe-standby";
          } else {
            outgoing?.remove();
          }
          this.outgoingImage = undefined;
          this.imageMotionTimer = undefined;
          this.imageMotionCleanup = undefined;
          if (!completed) return;
          const queued = this.queuedGalleryMove;
          this.queuedGalleryMove = undefined;
          if (queued) {
            void this.renderCurrent(queued.motion, queued.index);
          } else {
            settleResources();
          }
        };
        const handleAnimationEnd = (event) => {
          // A delayed event from the previous gallery motion can arrive after
          // the next listener is installed on the same rail in WebKit. The
          // name alone is not generation-specific when two consecutive
          // motions use the same direction, so never let an old event shorten
          // the current transition.
          if (
            event.target !== this.rail ||
            event.animationName !== expectedAnimationName ||
            motionStartedAt === undefined ||
            performance.now() - motionStartedAt < duration
          ) {
            return;
          }
          finishMotion(true);
        };
        const startMotion = () => {
          if (this.imageMotionCleanup !== finishMotion || motionStarted) return;
          motionStarted = true;
          if (this.imageMotionFrame) cancelAnimationFrame(this.imageMotionFrame);
          this.imageMotionFrame = undefined;
          if (startMotionTimer) window.clearTimeout(startMotionTimer);
          startMotionTimer = undefined;
          motionStartedAt = performance.now();
          this.rail.dataset.direction = motion;
          this.image.style.removeProperty("left");
          this.image.style.removeProperty("right");
          this.rail.style.removeProperty("transform");
          this.image.classList.remove("is-awaiting-motion");
          // Count cleanup from the actual animation start. A delayed WebKit
          // frame must not shorten the transition.
          const finishWhenReleased = () => {
            if (this.rail.hasAttribute("data-touch-hold")) {
              this.imageMotionTimer = window.setTimeout(finishWhenReleased, duration + 100);
            } else {
              finishMotion(true);
            }
          };
          this.imageMotionTimer = window.setTimeout(finishWhenReleased, duration + 100);
        };
        this.imageMotionCleanup = finishMotion;
        this.rail.addEventListener("animationend", handleAnimationEnd);
        // WebKit can starve requestAnimationFrame while the Safari UI thread
        // is busy. Whichever callback runs first starts the same motion once.
        this.imageMotionFrame = requestAnimationFrame(startMotion);
        startMotionTimer = window.setTimeout(startMotion, 100);
      } else if (fromFilmstrip) {
        if (this.filmstripFinishAfterDecode) this.finishFilmstripScroll();
      } else {
        void this.prepareShareFile(item);
        this.preloadAdjacentImages();
      }
    }

    installPreparedImage(image, animate) {
      const previous = this.image;
      this.image = image;
      image.className = "site-image-dialog-image";
      image.draggable = false;
      image.dataset.imageDialogImage = "";
      image.removeAttribute("aria-hidden");
      image.style.removeProperty("left");
      image.style.removeProperty("transform");
      if (!animate) {
        previous.replaceWith(image);
        return;
      }
      previous.removeAttribute("data-image-dialog-image");
      previous.setAttribute("aria-hidden", "true");
      previous.alt = "";
      previous.classList.add("site-image-dialog-image--outgoing");
      image.classList.add("is-awaiting-motion");
      if (image.parentElement !== this.rail) this.rail.append(image);
      this.outgoingImage = previous;
    }

    setOptionalNumericAttribute(element, name, value) {
      if (value) element.setAttribute(name, String(value));
      else element.removeAttribute(name);
    }

    handleGalleryArrowProximity = (event) => {
      if (event.pointerType !== "mouse" || this.arrows.hidden) return;
      const isNear = (button) => {
        const { left, right, top, bottom, width } = button.getBoundingClientRect();
        const margin = 22;
        return (
          width > 0 &&
          event.clientX >= left - margin &&
          event.clientX <= right + margin &&
          event.clientY >= top - margin &&
          event.clientY <= bottom + margin
        );
      };
      this.arrows.toggleAttribute("data-near-previous", isNear(this.previousButton));
      this.arrows.toggleAttribute("data-near-next", isNear(this.nextButton));
    };

    clearGalleryArrowProximity = () => {
      this.arrows.removeAttribute("data-near-previous");
      this.arrows.removeAttribute("data-near-next");
    };

    handleGalleryArrowClick(direction, fromPointer) {
      if (!this.isOpen || this.isClosing || this.informationOpen) return;

      let animate = false;
      if (fromPointer) {
        const now = performance.now();
        const previousClick = this.galleryArrowClickTimes[direction] ?? -Infinity;
        animate = now - previousClick >= GALLERY_ARROW_REPEAT_MS;
        this.galleryArrowClickTimes[direction] = now;
      }
      if (direction === "previous") this.previous(animate);
      else this.next(animate);
    }

    previous(animate = true, swipe) {
      const current = this.queuedGalleryMove?.index ?? this.pendingIndex ?? this.currentIndex;
      this.goTo(current - 1, "previous", animate, swipe);
    }

    next(animate = true, swipe) {
      const current = this.queuedGalleryMove?.index ?? this.pendingIndex ?? this.currentIndex;
      this.goTo(current + 1, "next", animate, swipe);
    }

    goTo(index, motion, animate = true, swipe) {
      if (this.items.length < 1 || this.gestureNavigationBlocked()) return;

      if (this.filmstripScrolling) this.resetFilmstripInteraction(false);
      this.hideTooltip();
      // Keep the user's choice of an unobstructed view while changing photos.
      const target = ((index % this.items.length) + this.items.length) % this.items.length;
      if (!animate && this.imageMotionCleanup) this.cancelImageMotion();
      if (this.imageMotionCleanup) {
        this.queuedGalleryMove =
          target === this.currentIndex ? undefined : { index: target, motion };
        return;
      }
      this.pendingIndex = target;
      void this.renderCurrent(motion, target, animate, false, swipe);
    }
  };
