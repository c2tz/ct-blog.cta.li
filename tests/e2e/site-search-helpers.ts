import { expect, type Locator } from "@playwright/test";

export async function useClassicSearch(dialog: Locator) {
  await expect(dialog.getByRole("searchbox", { name: "Mot-clé, titre ou contenu" })).toBeVisible();
}
