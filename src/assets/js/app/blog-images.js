import { hideSiteTooltip } from "./site-tooltips.js";
import { fileNameFromURL } from "./url.js";
import { isImagePreviewCandidate } from "./image-preview-candidates.js";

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

function linkPhotoToItsOwnPage(img) {
  const url = new URL(img.currentSrc || img.src, document.baseURI);
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;

  const label = img.alt.trim() || img.title.trim() || fileNameFromURL(url.href);
  const link = document.createElement("a");
  link.href = url.href;
  link.dataset.separatePhoto = "";
  link.dataset.astroReload = "";
  link.setAttribute("aria-label", `Ouvrir l’image seule : ${label}`);
  // Keep responsive picture sources together and leave browser Back in charge.
  const picture = img.closest("picture") ?? img;
  picture.before(link);
  link.append(picture);
  img.removeAttribute("data-image-dialog");
  img.removeAttribute("title");
  img.addEventListener("load", () => {
    const loaded = new URL(img.currentSrc || img.src, document.baseURI);
    if (loaded.protocol === "https:" || loaded.protocol === "http:") link.href = loaded.href;
  });
  return true;
}

export function prepareBlogImageDialogs() {
  const separatePhotoPage =
    matchMedia("(pointer: coarse)").matches &&
    new URLSearchParams(location.search).get("photo") === "separee";

  document.querySelectorAll(".site-prose").forEach((container) => {
    container.querySelectorAll("img").forEach((img) => {
      if (!isImagePreviewCandidate(img)) return;
      if (separatePhotoPage && linkPhotoToItsOwnPage(img)) return;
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
