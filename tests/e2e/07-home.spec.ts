/**
 * Suite 7 — Home screen
 * Verifica las secciones principales del home: tabs Líquido/Inversiones,
 * cards de cuentas, recientes y el título de la app.
 */
import { test, expect } from "@playwright/test";
import { waitForAppReady } from "./helpers";

test.describe("Pantalla Home", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
  });

  test("muestra el título 'Mis Finanzas'", async ({ page }) => {
    await expect(page.locator("text=Mis Finanzas")).toBeVisible();
  });

  test("muestra el tab '💧 Activos Líquidos'", async ({ page }) => {
    await expect(page.locator("text=💧 Activos Líquidos")).toBeVisible();
  });

  test("muestra el tab '📈 Inversiones'", async ({ page }) => {
    await expect(page.locator("text=📈 Inversiones")).toBeVisible();
  });

  test("las cuentas seeded aparecen en el carrusel del home", async ({ page }) => {
    // El home muestra cards con los nombres de cuentas líquidas
    await expect(
      page.locator("text=Banco Santander ARS")
        .or(page.locator("text=Efectivo ARS"))
        .or(page.locator("text=Billetera Crypto"))
        .first()
    ).toBeVisible({ timeout: 8_000 });
  });

  test("al cambiar a tab Inversiones muestra el broker", async ({ page }) => {
    await page.click("text=📈 Inversiones");
    await expect(page.locator("text=Broker / Inversiones")).toBeVisible({ timeout: 8_000 });
  });

  test("la sección de transacciones recientes está presente", async ({ page }) => {
    // El home siempre tiene sección de recientes (puede estar vacía)
    await expect(
      page.locator("text=Recientes")
        .or(page.locator("text=Últimas transacciones"))
        .or(page.locator("text=No hay transacciones"))
        .first()
    ).toBeVisible({ timeout: 8_000 });
  });
});
