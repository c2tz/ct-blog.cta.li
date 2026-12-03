import { SITE_EVENTS } from "@/lib/site-contracts";
import { hasSearchAiConsent } from "./site-search-consent.js";

export function initSearchMaterialEffects(root) {
  if (root.dataset.materialEffectsEnhanced === "true") return;
  const button = root.querySelector("[data-search-open]");
  const ripple = root.querySelector("md-ripple.site-search-material-ripple");
  if (!button || !ripple) return;
  root.dataset.materialEffectsEnhanced = "true";
  const sync = () => {
    ripple.disabled =
      button.disabled ||
      (root.dataset.searchAiEnabled === "true" &&
        hasSearchAiConsent() &&
        document.documentElement.dataset.homeDetailView === "true");
  };
  const observer = new MutationObserver(sync);
  observer.observe(button, { attributes: true, attributeFilter: ["disabled"] });
  document.addEventListener(SITE_EVENTS.homeDetailViewChange, sync);
  document.addEventListener(SITE_EVENTS.consentChange, sync);
  document.addEventListener(
    "astro:before-swap",
    () => {
      observer.disconnect();
      document.removeEventListener(SITE_EVENTS.homeDetailViewChange, sync);
      document.removeEventListener(SITE_EVENTS.consentChange, sync);
    },
    { once: true },
  );
  sync();
}
