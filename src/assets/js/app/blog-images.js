import { hideSiteTooltip } from "./site-tooltips.js";
import { fileNameFromURL } from "./url.js";
import { articleImageViewerEnabled, isImagePreviewCandidate } from "./image-preview-candidates.js";

function setImageDialogLabel(img) {
  const filename = fileNameFromURL(img.currentSrc || img.src);
  const label = img.alt.trim() || img.title.trim() || img.dataset.tooltip?.trim() || filename;
  img.setAttribute("aria-label", `Agrandir l’image : ${label}`);
  img.dataset.tooltip = label;
  img.dataset.tooltipAnchor = "cursor";
  // A touch on a photo starts scrolling or opens the viewer, not a tooltip.
  img.dataset.tooltipTouchGestures = "off";
  img.dataset.tooltipSuppressPointerFocus = "";
  img.removeAttribute("title");
}

export function prepareBlogImageDialogs() {
  const viewerEnabled = articleImageViewerEnabled();

  document.querySelectorAll(".site-prose").forEach((container) => {
    container.querySelectorAll("img").forEach((img) => {
      if (!isImagePreviewCandidate(img)) return;
      if (!viewerEnabled) {
        img.removeAttribute("data-image-dialog");
        img.dataset.tooltipTouchGestures = "off";
        img.dataset.tooltipSuppressPointerFocus = "";
        return;
      }
      if (img.dataset.imageDialogPrepared === "true") {
        setImageDialogLabel(img);
        return;
      }

      img.dataset.imageDialog = "";
      img.dataset.imageDialogPrepared = "true";
      img.setAttribute("role", "button");
      img.setAttribute("aria-haspopup", "dialog");
      if (!img.hasAttribute("tabindex")) img.tabIndex = 0;
      setImageDialogLabel(img);

      const setSize = () => {
        setImageDialogLabel(img);
      };

      if (img.complete) {
        setSize();
      } else {
        img.addEventListener("load", setSize, { once: true });
      }

      if (!img.dataset.imageDialogTooltipBound) {
        img.dataset.imageDialogTooltipBound = "true";
        img.addEventListener("click", () => {
          // Dismiss the image label here. The preview controller owns closing
          // an ancestor rich tooltip after WebKit finishes the activation frame.
          hideSiteTooltip({ simpleOnly: true });
        });
      }

      img.decoding = "async";
    });
  });
}
