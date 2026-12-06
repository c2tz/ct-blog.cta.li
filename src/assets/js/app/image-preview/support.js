import { fileNameFromURL as resolveFileNameFromURL } from "../url.js";

export const DOUBLE_TAP_DISTANCE = 34;
export const DOUBLE_TAP_MS = 280;
export const CHECK_ICON = "\uE5CA";
export const FULLSCREEN_EXIT_ICON = "\uE5D1";
export const FULLSCREEN_ICON = "\uE5D0";
export const GALLERY_MOTION_DURATION_MS = 650;
export const GALLERY_ARROW_REPEAT_MS = 750;
const HISTORY_STATE_KEY = "__siteImageDialog";
export const IMAGE_DIALOG_SCRIM_OPACITY = 0.82;
export const INFORMATION_LOADING_DELAY_MS = 200;
export const SHARE_FEEDBACK_DURATION_MS = 2200;
export const SHARE_ICON = "\uE80D";
export const DRAG_AXIS_LOCK_DISTANCE = 8;
export const DISMISS_DISTANCE = 84;
export const DISMISS_VELOCITY = 0.5;
export const SWIPE_DISTANCE = 56;
export const SWIPE_DURATION_MS = 900;
export const SWIPE_VELOCITY = 0.45;
export const TAP_DISTANCE = 10;
export const TAP_DURATION_MS = 360;
export const ZOOM_GESTURE_COOLDOWN_MS = 240;
// Pinch zoom can settle slightly above 1. Hysteresis avoids flickering between
// panning and dismissal near the resting scale.
export const ZOOM_EPSILON = 0.05;
export const ZOOM_REST_EPSILON = 0.03;

export const IMAGE_DIALOG_OPEN_ANIMATION = {
  dialog: [[[{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "linear", fill: "both" }]],
  scrim: [
    [
      [{ opacity: 0 }, { opacity: IMAGE_DIALOG_SCRIM_OPACITY }],
      { duration: 240, easing: "linear" },
    ],
  ],
  // Transforming this ancestor temporarily reanchors the fixed toolbar to
  // the content box. Opacity keeps its viewport anchor stable throughout.
  content: [
    [[{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" }],
  ],
};

export const IMAGE_DIALOG_CLOSE_ANIMATION = {
  dialog: [[[{ opacity: 1 }, { opacity: 0 }], { duration: 75, easing: "linear", fill: "both" }]],
  scrim: [
    [
      [{ opacity: IMAGE_DIALOG_SCRIM_OPACITY }, { opacity: 0 }],
      { duration: 120, easing: "linear", fill: "both" },
    ],
  ],
  content: [[[{ opacity: 1 }, { opacity: 0 }], { duration: 75, easing: "linear", fill: "both" }]],
};

export const INFORMATION_DIALOG_OPEN_ANIMATION = {
  dialog: [
    [
      [
        { opacity: 0, transform: "translateY(0.5rem) scale(0.98)" },
        { opacity: 1, transform: "translateY(0) scale(1)" },
      ],
      { duration: 240, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "both" },
    ],
  ],
  scrim: [[[{ opacity: 0 }, { opacity: 0.32 }], { duration: 180, easing: "linear", fill: "both" }]],
};

export const INFORMATION_DIALOG_CLOSE_ANIMATION = {
  dialog: [
    [
      [
        { opacity: 1, transform: "translateY(0) scale(1)" },
        { opacity: 0, transform: "translateY(0.25rem) scale(0.99)" },
      ],
      { duration: 120, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "both" },
    ],
  ],
  scrim: [[[{ opacity: 0.32 }, { opacity: 0 }], { duration: 120, easing: "linear", fill: "both" }]],
};

export function fileNameFromURL(src, baseURI = document.baseURI) {
  return resolveFileNameFromURL(src, baseURI, { trailingSlash: "last-segment" });
}

export function requiredElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) throw new Error(`Élément du lecteur d’images introuvable : ${selector}`);
  return element;
}

export function distanceBetween(first, second) {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

// The reference iPhone recording loses about 15% of the remaining distance
// per 60 Hz frame after release. Model that decay, without overshoot.
export function touchSlideFinish(distance) {
  const timeConstant = 101;
  const duration = Math.round(
    clamp(timeConstant * Math.log(Math.max(1, distance) / 0.8), 210, 580),
  );
  const fallback = "cubic-bezier(0.16, 0.82, 0.3, 1)";
  if (!CSS.supports("animation-timing-function", "linear(0, 1)")) {
    return { duration, easing: fallback };
  }
  const span = 1 - Math.exp(-duration / timeConstant);
  const steps = 30;
  const points = Array.from({ length: steps + 1 }, (_, step) =>
    ((1 - Math.exp((-duration * step) / steps / timeConstant)) / span).toFixed(5),
  );
  return { duration, easing: `linear(${points.join(", ")})` };
}

export function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function formatByteSize(bytes) {
  const exact = new Intl.NumberFormat("fr-FR").format(bytes);
  if (bytes < 1024) return `${exact} octet${bytes > 1 ? "s" : ""}`;

  const units = ["ko", "Mo", "Go"];
  const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)) - 1, units.length - 1);
  const value = bytes / 1024 ** (unitIndex + 1);
  const compact = new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: value >= 100 ? 0 : value >= 10 ? 1 : 2,
  }).format(value);

  return `${compact} ${units[unitIndex]} (${exact} octets)`;
}

export function formatImageDate(value) {
  if (!value) return "Indisponible";

  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return "Indisponible";

  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

export function imageTypeLabel(src, contentType) {
  const mimeSubtype = contentType?.match(/^image\/([^;]+)/i)?.[1];
  let format = mimeSubtype;

  try {
    const parsed = new URL(src, document.baseURI);
    format ||= parsed.searchParams.get("f") || undefined;
    format ||= fileNameFromURL(src).split(".").pop();
  } catch {}

  const labels = new Map([
    ["avif", "AVIF"],
    ["gif", "GIF"],
    ["jpeg", "JPEG"],
    ["jpg", "JPEG"],
    ["png", "PNG"],
    ["svg+xml", "SVG"],
    ["webp", "WebP"],
  ]);
  const normalized = format?.toLowerCase();

  return normalized ? `Image ${labels.get(normalized) ?? normalized.toUpperCase()}` : "Image";
}

export function loadedResourceSize(src) {
  if (typeof performance === "undefined") return 0;

  const entry = performance.getEntriesByName(src, "resource").at(-1);
  return entry?.encodedBodySize || entry?.transferSize || 0;
}

export function isHistoryMarker(state, token) {
  return Boolean(state && typeof state === "object" && state[HISTORY_STATE_KEY] === token);
}

export function historyStateWithMarker(token) {
  const current = history.state;
  return {
    ...(current && typeof current === "object" ? current : {}),
    [HISTORY_STATE_KEY]: token,
  };
}

export function restoreInlineStyle(style, property, value) {
  if (value) style.setProperty(property, value);
  else style.removeProperty(property);
}

export function decodeImageSource(src) {
  return new Promise((resolve) => {
    const image = new Image();
    let decoding = false;
    const finish = (result) => {
      image.onload = null;
      image.onerror = null;
      resolve(result);
    };
    const prepare = async () => {
      if (decoding) return;
      decoding = true;
      if (!image.naturalWidth) {
        finish(null);
        return;
      }
      try {
        await image.decode?.();
      } catch {
        // Some engines reject decode for an image they can still render.
      }
      finish(image);
    };

    image.decoding = "async";
    image.onload = prepare;
    image.onerror = () => finish(null);
    image.src = src;
    if (image.complete) queueMicrotask(prepare);
  });
}
