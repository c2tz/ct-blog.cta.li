export function hasSearchAiConsent() {
  try {
    return window.cookieConsent?.acceptedService("blog-ai", "functionality") === true;
  } catch {
    return false;
  }
}
