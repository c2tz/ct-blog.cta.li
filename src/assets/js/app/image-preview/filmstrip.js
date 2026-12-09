import filmstripStyles from "@/assets/css/components/_image-filmstrip.scss?inline";
import { areSiteAnimationsEnabled } from "../site-motion.js";

function ensureFilmstripStyles() {
  const id = "site-image-filmstrip-styles";
  if (document.getElementById(id)) return;

  // Astro otherwise attaches the stylesheet to every page hosting the dialog.
  const style = document.createElement("style");
  style.id = id;
  style.textContent = filmstripStyles;
  document.head.append(style);
}

export const withImagePreviewFilmstrip = (Base) =>
  class extends Base {
    createFilmstripControls() {
      this.arrows = document.createElement("div");
      this.arrows.className = "site-image-dialog-arrows";
      this.arrows.dataset.imageDialogArrows = "";
      this.arrows.hidden = true;
      const arrow = (direction, label, icon) => {
        const button = document.createElement("md-icon-button");
        button.type = "button";
        button.setAttribute("aria-label", label);
        button.setAttribute(`data-image-${direction}`, "");
        const glyph = document.createElement("md-icon");
        glyph.setAttribute("aria-hidden", "true");
        glyph.textContent = String.fromCodePoint(icon);
        button.append(glyph);
        return button;
      };
      this.previousButton = arrow("previous", "Image précédente", 0xe5cb);
      this.nextButton = arrow("next", "Image suivante", 0xe5cc);
      this.arrows.append(this.previousButton, this.nextButton);

      this.filmstrip = document.createElement("div");
      this.filmstrip.className = "site-image-dialog-filmstrip";
      this.filmstrip.dataset.imageDialogFilmstrip = "";
      this.filmstrip.setAttribute("role", "group");
      this.filmstrip.setAttribute("aria-label", "Miniatures de la galerie");
      this.filmstrip.hidden = true;
      this.toolbar.before(this.arrows, this.filmstrip);
    }

    buildFilmstrip() {
      const hasGallery =
        this.items.length > 1 && matchMedia("(hover: hover), (pointer: fine)").matches;
      if (hasGallery) ensureFilmstripStyles();
      this.resetFilmstripInteraction();
      this.cancelThumbnailTransitions();
      this.filmstrip.hidden = !hasGallery;
      this.arrows.hidden = !hasGallery;
      this.shell.toggleAttribute("data-image-gallery", hasGallery);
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
      const reference = this.pendingIndex ?? this.currentIndex;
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
      if (event.pointerType === "touch" || event.button !== 0) return;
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
      void this.renderCurrent(undefined, index, true).then(() => {
        if (this.filmstripFinishAfterDecode && this.pendingIndex === undefined) {
          this.finishFilmstripScroll();
        }
      });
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
    }

    resetFilmstripInteraction(resetClick = true) {
      window.clearTimeout(this.filmstripScrollTimer);
      if (this.filmstripScrollFrame) cancelAnimationFrame(this.filmstripScrollFrame);
      this.filmstripScrollFrame = undefined;
      this.filmstripScrolling = false;
      this.filmstripFinishAfterDecode = false;
      const pointerId = this.filmstripDrag?.pointerId;
      this.filmstripDrag = undefined;
      if (pointerId !== undefined && this.filmstrip.hasPointerCapture(pointerId)) {
        this.filmstrip.releasePointerCapture(pointerId);
      }
      if (resetClick) this.suppressFilmstripClick = false;
      this.filmstrip.removeAttribute("data-dragging");
    }

    clearFilmstrip() {
      this.resetFilmstripInteraction();
      this.cancelThumbnailTransitions();
      this.filmstrip.replaceChildren();
      this.filmstrip.hidden = true;
      this.arrows.hidden = true;
      this.activeThumbnail = undefined;
      this.shell.removeAttribute("data-image-gallery");
    }
  };
