import { SITE_EVENTS } from "@/lib/site-contracts";
import { isArticleQuestion } from "./site-search-intent.js";
import { hasSearchAiConsent } from "./site-search-consent.js";

const QUESTION_LIMIT = 1200;
const REQUEST_TIMEOUT_MS = 45_000;

function articleSource(value) {
  if (!value || typeof value.title !== "string" || typeof value.url !== "string") return null;
  try {
    const url = new URL(value.url, window.location.origin);
    if (
      url.origin !== window.location.origin ||
      !url.pathname.startsWith("/posts/") ||
      url.pathname === "/posts/" ||
      url.search ||
      url.hash ||
      url.username ||
      url.password
    ) {
      return null;
    }
    return { title: value.title.slice(0, 300), url: url.pathname };
  } catch {
    return null;
  }
}

class SearchAiController {
  constructor(root) {
    this.root = root;
    this.panel = root.querySelector("[data-search-ai]");
    this.input = root.querySelector("[data-search-input]");
    this.retry = this.panel.querySelector("[data-ai-retry]");
    this.status = this.panel.querySelector("[data-ai-status]");
    this.result = this.panel.querySelector("[data-ai-result]");
    this.answer = this.panel.querySelector("[data-ai-answer]");
    this.sourcesSection = this.panel.querySelector("[data-ai-sources-section]");
    this.sources = this.panel.querySelector("[data-ai-sources]");
    this.dialog = root.closest("md-dialog");
    this.query = "";
    this.searchQuery = "";
    this.titles = [];
    this.completedQuery = "";
    this.ready = false;
    this.debounce = 0;
    this.request = null;
    this.timeout = 0;
    this.cache = new Map();

    this.handleAvailabilityChange = () => {
      const consented = hasSearchAiConsent();
      if (!consented) this.cache.clear();
      const active = document.documentElement.dataset.homeDetailView === "true" && consented;
      if (active === this.active) return;
      this.active = active;
      this.reset();
      this.query = "";
      if (this.active) this.updateQuery(this.input.value ?? "");
    };
    this.retry.addEventListener("click", () => {
      this.completedQuery = "";
      void this.ask();
    });
    this.handleClose = () => {
      this.reset();
      this.query = "";
    };
    this.dialog?.addEventListener("closed", this.handleClose);
    this.handlePageHide = () => this.reset();
    document.addEventListener(SITE_EVENTS.homeDetailViewChange, this.handleAvailabilityChange);
    document.addEventListener(SITE_EVENTS.consentChange, this.handleAvailabilityChange);
    window.addEventListener("pagehide", this.handlePageHide);
    document.addEventListener("astro:before-swap", () => this.destroy(), { once: true });
    this.handleAvailabilityChange();
  }

  updateQuery(value) {
    const query = String(value).trim();
    if (query === this.query) return;
    this.reset();
    this.query = query;
    if (!this.active || (this.dialog && !this.dialog.open) || !isArticleQuestion(query)) return;
    // Leave the classic field, filters and results usable throughout the request.
    // A pause avoids submitting every partial phrase while someone types.
    this.debounce = window.setTimeout(() => {
      this.debounce = 0;
      this.ready = true;
      void this.ask();
    }, 1400);
  }

  updateResults(query, titles) {
    if (query !== this.query) return;
    this.searchQuery = query;
    this.titles = titles;
    if (!isArticleQuestion(query, titles)) {
      this.reset();
      return;
    }
    void this.ask();
  }

  focus() {
    const control = this.input.shadowRoot?.querySelector("input");
    (control ?? this.input).focus({ preventScroll: true });
  }

  cancel() {
    this.request?.abort();
    this.request = null;
    window.clearTimeout(this.timeout);
    this.timeout = 0;
    this.panel.removeAttribute("aria-busy");
    if (this.status.dataset.pending === "true") this.status.textContent = "";
    delete this.status.dataset.pending;
  }

  reset() {
    this.cancel();
    window.clearTimeout(this.debounce);
    this.debounce = 0;
    this.ready = false;
    this.completedQuery = "";
    this.panel.hidden = true;
    this.status.textContent = "";
    this.status.classList.remove("sr-only");
    this.answer.textContent = "";
    this.sources.replaceChildren();
    this.result.hidden = true;
    this.sourcesSection.hidden = true;
    this.retry.hidden = true;
  }

  async ask() {
    if (
      !this.active ||
      !hasSearchAiConsent() ||
      this.request ||
      !this.ready ||
      this.searchQuery !== this.query ||
      this.completedQuery === this.query ||
      !isArticleQuestion(this.query, this.titles) ||
      document.documentElement.dataset.homeDetailView !== "true"
    ) {
      return;
    }
    const question = String(this.input.value ?? "").trim();
    if (!question || question.length > QUESTION_LIMIT) {
      this.status.textContent = `Saisissez une question de 1 à ${QUESTION_LIMIT} caractères.`;
      this.focus();
      return;
    }
    this.panel.hidden = false;
    this.completedQuery = question;
    if (this.cache.has(question)) {
      this.showAnswer(this.cache.get(question));
      return;
    }
    const controller = new AbortController();
    this.request = controller;
    this.panel.setAttribute("aria-busy", "true");
    this.retry.hidden = true;
    this.result.hidden = true;
    this.status.textContent = "Lecture des articles…";
    this.status.dataset.pending = "true";
    this.timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch("/api/blog-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ question }),
        signal: controller.signal,
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await response.json();
      if (this.request !== controller || !this.active || !hasSearchAiConsent()) return;
      if (!response.ok) {
        const message =
          typeof data?.error === "string"
            ? data.error.slice(0, 300)
            : "Impossible de répondre pour le moment.";
        throw new Error(message);
      }
      if (typeof data?.answer !== "string" || !data.answer.trim() || !Array.isArray(data.sources)) {
        throw new Error("La réponse n’a pas pu être lue. Réessayez.");
      }
      // Small, in-memory cache for repeated questions on this page only.
      if (this.cache.size >= 5) this.cache.delete(this.cache.keys().next().value);
      this.cache.set(question, data);
      this.showAnswer(data);
    } catch (error) {
      if (this.request !== controller || !this.active || !hasSearchAiConsent()) return;
      this.status.textContent = controller.signal.aborted
        ? "La réponse prend trop de temps. Réessayez."
        : error instanceof Error && error.name !== "TypeError" && error.name !== "SyntaxError"
          ? error.message
          : "Connexion impossible. Réessayez dans un instant.";
      this.retry.hidden = false;
    } finally {
      if (this.request === controller) {
        delete this.status.dataset.pending;
        this.cancel();
      }
    }
  }

  showAnswer(data) {
    this.answer.textContent = data.answer;
    this.sources.replaceChildren();
    const seen = new Set();
    data.sources
      .slice(0, 8)
      .map(articleSource)
      .filter(Boolean)
      .forEach((source) => {
        if (seen.has(source.url)) return;
        seen.add(source.url);
        const link = document.createElement("md-assist-chip");
        link.href = source.url;
        link.textContent = source.title;
        this.sources.append(link);
      });
    this.sourcesSection.hidden = this.sources.childElementCount === 0;
    this.result.hidden = false;
    this.status.classList.add("sr-only");
    this.status.textContent = "Réponse disponible ci-dessous.";
  }

  destroy() {
    this.reset();
    this.cache.clear();
    document.removeEventListener(SITE_EVENTS.homeDetailViewChange, this.handleAvailabilityChange);
    document.removeEventListener(SITE_EVENTS.consentChange, this.handleAvailabilityChange);
    window.removeEventListener("pagehide", this.handlePageHide);
    this.dialog?.removeEventListener("closed", this.handleClose);
  }
}

export function initSearchAi(root) {
  return root.querySelector("[data-search-ai]") ? new SearchAiController(root) : undefined;
}
