import { expect, test } from "@playwright/test";

test("exibe a página pública", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A igreja abre a porta para quem precisa." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Quero ser voluntário" }).first()).toBeVisible();
});
