import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";

const images = import.meta.glob<ImageMetadata>(
  "/src/content/blog/images/**/*.{avif,gif,jpeg,jpg,png,webp}",
  { import: "default" },
);
const localRoot = new URL("https://blog-images.invalid/");

export async function getBlogImageThumbnails(filePath?: string, imagePaths?: string[]) {
  if (!filePath || !imagePaths || imagePaths.length < 2) return undefined;
  const postURL = new URL(filePath.replaceAll("\\", "/"), localRoot);
  const localImages = new Set(
    imagePaths.flatMap((source) => {
      const url = new URL(source, postURL);
      if (url.origin !== localRoot.origin) return [];
      const key = decodeURIComponent(url.pathname);
      return Object.hasOwn(images, key) ? [key] : [];
    }),
  );
  if (!localImages.size) return undefined;

  const entries = await Promise.all(
    [...localImages].map(async (key) => {
      const image = await images[key]();
      const [original, thumbnail] = await Promise.all([
        getImage({ src: image, width: image.width, format: "webp" }),
        getImage({ src: image, width: Math.min(160, image.width), format: "webp" }),
      ]);
      return [original.src, thumbnail.src] as const;
    }),
  );
  return JSON.stringify(Object.fromEntries(entries));
}
