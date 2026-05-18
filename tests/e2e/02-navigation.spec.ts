/**
 * Suite 2 — Navegación
 * Verifica que el BottomNav lleve a cada tab correctamente.
 */
import { test, expect } from "@playwright/test";
import { waitForAppReady, goToAccounts, goToGoals, goToAnalytics } from "./helpers";

test.describe("Navegación por tabs", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
  });

  test("tab Cuentas → muestra header 'Cuentas'", async ({ page }) => {
    await goToAccounts(page);
    await expect(page.locator("text=Cuentas").first()).toBeVisible();
  });

  test("tab Cuentas → muestra sección Activos Líquidos", async ({ page }) => {
    await goToAccounts(page);
    // CSS textTransform:uppercase renders as "ACTIVOS LÍQUIDOS"; text= selector is case-insensitive
    await expect(page.locator("text=Activos Líquidos").first()).toBeVisible();
  });

  test("tab Cuentas → muestra sección Inversiones", async ({ page }) => {
    await goToAccounts(page);
    await expect(page.locator("text=Inversiones").first()).toBeVisible();
  });

  test("tab Metas → muestra header de goals", async ({ page }) => {
    await goToGoals(page);
    // El header de goals siempre muestra el título
    await expect(page.locator("text=Metas").first()).toBeVisible();
  });

  test("tab Análisis → carga sin errores", async ({ page }) => {
    await goToAnalytics(page);
    // La pantalla carga y el BottomNav sigue visible
    await expect(page.locator("text=Análisis").first()).toBeVisible();
  });

  test("desde Cuentas se puede volver al Home", async ({ page }) => {
    await goToAccounts(page);
    // Both home and accounts screens keep their own BottomNav in DOM; use .last() to click
    // the accounts screen's BottomNav "Inicio" button (not the hidden home screen's one)
    await page.locator("text=Inicio").last().click();
    await expect(page.locator("text=Mis Finanzas")).toBeVisible();
  });
});
