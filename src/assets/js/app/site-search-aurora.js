import { GoogleAurora } from "./google-aurora.js";
import { SITE_EVENTS } from "@/lib/site-contracts";
import { hasSearchAiConsent } from "./site-search-consent.js";
import auroraStyles from "@/assets/css/components/site-search-aurora.scss?inline";

export function initSearchAuroras() {
  if (!document.querySelector("style[data-site-search-aurora-styles]")) {
    const stylesheet = document.createElement("style");
    stylesheet.dataset.siteSearchAuroraStyles = "";
    stylesheet.textContent = auroraStyles;
    document.head.append(stylesheet);
  }
  document
    .querySelectorAll("[data-site-search-trigger][data-search-ai-enabled=true]")
    .forEach((root) => {
      if (root.dataset.auroraEnhanced === "true") return;
      root.dataset.auroraEnhanced = "true";
      const button = root.querySelector("[data-search-open]");
      const halo = button.querySelector(".CcxW7b");
      const layer = halo?.querySelector(".fZhNMe");
      const blurLayer = halo?.querySelector(".eruMcc");
      if (!halo || !layer || !blurLayer) return;
      const aurora = new GoogleAurora(halo, layer, blurLayer, undefined, true);
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      let interval = 0;
      let hovering = false;
      let pointer;
      const available = () =>
        document.documentElement.dataset.homeDetailView === "true" &&
        hasSearchAiConsent() &&
        root.dataset.searchLoaderArmed === "true" &&
        !button.disabled &&
        !document.hidden;
      const motionAllowed = () =>
        document.documentElement.dataset.motion === "on" && !reducedMotion.matches;
      const stop = () => {
        window.clearInterval(interval);
        interval = 0;
        hovering = false;
        aurora.Ca();
        aurora.cancel();
        aurora.Ka?.cancel();
        layer.style.removeProperty("opacity");
      };
      const replay = () => {
        if (!available() || !motionAllowed() || hovering) return;
        aurora.animate(false);
        aurora.animate(true, 1000);
      };
      const showHover = () => {
        if (motionAllowed()) {
          aurora.Na(button, 4, 1.5);
          if (pointer) aurora.Ua(pointer);
          return;
        }
        // Use the same angle without a timed animation. Pointer moves can update
        // this frame directly; reduced-motion keeps the frame fixed instead.
        const bounds = button.getBoundingClientRect();
        const angle = pointer
          ? (180 / Math.PI) *
            Math.atan2(
              (pointer.clientY - bounds.top - bounds.height / 2) / 1.5,
              (pointer.clientX - bounds.left - bounds.width / 2) / 4,
            )
          : 0;
        layer.style.setProperty("--q9niGe", `${angle - 167}deg`);
        layer.style.setProperty("--cqcjz", `${angle - 142}deg`);
        layer.style.opacity = "1";
      };
      const sync = () => {
        // The lazy module may arrive after pointerenter. Recover an existing
        // mouse hover instead of leaving only the intermittent preview pulse.
        const alreadyHovering =
          hovering || (window.matchMedia("(any-hover: hover)").matches && button.matches(":hover"));
        stop();
        if (!available()) return;
        hovering = alreadyHovering;
        if (hovering) showHover();
        if (motionAllowed()) {
          if (!hovering) replay();
          interval = window.setInterval(replay, 1800);
        }
      };
      const enter = (event) => {
        if (event.pointerType !== "mouse" || !available()) return;
        pointer = { clientX: event.clientX, clientY: event.clientY };
        hovering = true;
        showHover();
      };
      const leave = (event) => {
        if (event.pointerType !== "mouse" || !hovering) return;
        hovering = false;
        if (motionAllowed()) aurora.Ca();
        else layer.style.removeProperty("opacity");
      };
      const move = (event) => {
        if (event.pointerType !== "mouse" || !hovering || !available()) return;
        pointer = { clientX: event.clientX, clientY: event.clientY };
        if (!motionAllowed() && !reducedMotion.matches) showHover();
      };
      const observer = new MutationObserver(sync);
      observer.observe(root, { attributes: true, attributeFilter: ["data-search-loader-armed"] });
      observer.observe(button, { attributes: true, attributeFilter: ["disabled"] });
      button.addEventListener("pointerenter", enter);
      button.addEventListener("pointerleave", leave);
      button.addEventListener("pointermove", move, { passive: true });
      button.addEventListener("click", replay);
      document.addEventListener(SITE_EVENTS.homeDetailViewChange, sync);
      document.addEventListener(SITE_EVENTS.consentChange, sync);
      document.addEventListener(SITE_EVENTS.motionChange, sync);
      document.addEventListener("visibilitychange", sync);
      reducedMotion.addEventListener("change", sync);
      window.addEventListener("pagehide", stop);
      window.addEventListener("pageshow", sync);
      document.addEventListener(
        "astro:before-swap",
        () => {
          stop();
          observer.disconnect();
          button.removeEventListener("pointerenter", enter);
          button.removeEventListener("pointerleave", leave);
          button.removeEventListener("pointermove", move);
          button.removeEventListener("click", replay);
          document.removeEventListener(SITE_EVENTS.homeDetailViewChange, sync);
          document.removeEventListener(SITE_EVENTS.consentChange, sync);
          document.removeEventListener(SITE_EVENTS.motionChange, sync);
          document.removeEventListener("visibilitychange", sync);
          reducedMotion.removeEventListener("change", sync);
          window.removeEventListener("pagehide", stop);
          window.removeEventListener("pageshow", sync);
        },
        { once: true },
      );
      sync();
    });
}
