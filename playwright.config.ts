import { defineConfig, devices, type PlaywrightTestProject } from "@playwright/test";

const PORT = 4322;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const reuseExistingBuild = process.env.PLAYWRIGHT_REUSE_BUILD === "1";
const nightly = process.env.PLAYWRIGHT_NIGHTLY === "1";
const firefoxNightlyTestMatch =
  /(?:image-preview-(?:core|interactions|generated|viewport|mobile)|site-resilience)\.spec\.ts/;
const webkitPullRequestTestMatch =
  /(?:image-preview-(?:core|interactions|generated|viewport|mobile)|site-(?:ai-search|reading|archive|consent(?:-contexts)?|content|giscus|loading-recovery|motion|navigation|rendering|search|search-ranking|tooltips))\.spec\.ts/;

// The standard Chromium lane is dimension-based instead of repeating every
// logical test through the full theme/viewport cross-product:
// - desktop-light owns every non-nightly spec;
// - desktop-dark retains specs with explicit light/dark assertions;
// - mobile-light retains responsive, touch and mobile-critical paths;
// - mobile-dark retains the dedicated home/theme and rendering cross-product.
// WebKit remains unchanged below for every targeted desktop/mobile and
// light/dark combination. Resilience is nightly-only by contract in its spec.
const chromiumDesktopLightTestMatch = /\.spec\.ts/;
const chromiumStandardTestIgnore = /site-resilience\.spec\.ts/;
const chromiumDesktopDarkTestMatch =
  /site-(?:ai-search|reading|consent-ui|content|home-theme|motion|rendering)\.spec\.ts/;
const chromiumMobileLightTestMatch =
  /(?:image-preview-(?:core|interactions|generated|viewport|mobile)|site-(?:ai-search|reading|archive|consent(?:-contexts)?|content|giscus|home-theme|loading-recovery|motion|navigation|rendering|search|search-ranking|tooltips))\.spec\.ts/;
const chromiumMobileDarkTestMatch =
  /site-(?:ai-search|reading|home-theme|motion|rendering)\.spec\.ts/;

const desktopViewport = { width: 1440, height: 1100 };
const chromiumDesktop = { ...devices["Desktop Chrome"], viewport: desktopViewport };
const chromiumMobile = { ...devices["iPhone 14"], browserName: "chromium" as const };
const webkitDesktop = { ...devices["Desktop Safari"], viewport: desktopViewport };
const webkitMobile = { ...devices["iPhone 14"], browserName: "webkit" as const };

function themedProjects(name: string, project: PlaywrightTestProject): PlaywrightTestProject[] {
  return (["light", "dark"] as const).map((colorScheme) => ({
    ...project,
    name: `${name}-${colorScheme}`,
    use: { ...project.use, colorScheme },
  }));
}

const nightlyProjects = nightly
  ? [
      ...themedProjects("firefox-nightly-desktop", {
        testMatch: firefoxNightlyTestMatch,
        use: {
          ...devices["Desktop Firefox"],
          browserName: "firefox",
          viewport: desktopViewport,
        },
      }),
      // Firefox has no phone engine. This keeps its real engine while exercising
      // the site's phone-sized, coarse-pointer responsive behavior.
      ...themedProjects("firefox-nightly-mobile", {
        testMatch: firefoxNightlyTestMatch,
        use: {
          browserName: "firefox",
          deviceScaleFactor: 2,
          hasTouch: true,
          viewport: { width: 390, height: 664 },
        },
      }),
      ...themedProjects("webkit-nightly-desktop", { use: webkitDesktop }),
      ...themedProjects("webkit-nightly-mobile", { use: webkitMobile }),
    ]
  : [];

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  failOnFlakyTests: true,
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR || "test-results",
  reporter: nightly
    ? [
        ["list"],
        [
          "html",
          {
            open: "never",
            outputFolder: process.env.PLAYWRIGHT_HTML_OUTPUT_DIR || "playwright-report",
          },
        ],
      ]
    : [["list"]],
  retries: nightly ? 1 : 0,
  timeout: 30_000,
  expect: {
    timeout: 7_000,
  },
  use: {
    baseURL: BASE_URL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: nightly ? "retain-on-failure" : "off",
  },
  webServer: {
    command: reuseExistingBuild
      ? `node scripts/preview-test-server.mjs --port ${PORT}`
      : `pnpm build:test && node scripts/preview-test-server.mjs --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === "1",
    timeout: 120_000,
  },
  projects: [
    {
      name: "desktop-light",
      testMatch: chromiumDesktopLightTestMatch,
      testIgnore: chromiumStandardTestIgnore,
      use: { ...chromiumDesktop, colorScheme: "light" },
    },
    {
      name: "desktop-dark",
      testMatch: chromiumDesktopDarkTestMatch,
      use: { ...chromiumDesktop, colorScheme: "dark" },
    },
    {
      name: "mobile-light",
      testMatch: chromiumMobileLightTestMatch,
      use: { ...chromiumMobile, colorScheme: "light" },
    },
    {
      name: "mobile-dark",
      testMatch: chromiumMobileDarkTestMatch,
      use: { ...chromiumMobile, colorScheme: "dark" },
    },
    ...themedProjects("webkit-desktop", {
      testMatch: webkitPullRequestTestMatch,
      use: webkitDesktop,
    }),
    ...themedProjects("webkit-mobile", {
      testMatch: webkitPullRequestTestMatch,
      use: webkitMobile,
    }),
    ...nightlyProjects,
  ],
});
