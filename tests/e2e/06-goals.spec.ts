/**
 * Suite 6 — Metas (Goals)
 * Verifica los botones nuevos: "+ Abonar" y "✓ Completar" en las cards de goals,
 * y el acceso al modal de edición.
 */
import { test, expect } from "@playwright/test";
import { waitForAppReady, goToGoals } from "./helpers";

test.describe("Pantalla Metas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    await goToGoals(page);
  });

  test("la pantalla Metas carga y muestra su header", async ({ page }) => {
    await expect(page.locator("text=Mis Objetivos")).toBeVisible();
  });

  test("el botón '+ Nuevo' está visible", async ({ page }) => {
    // El botón de nuevo objetivo siempre aparece en el header
    await expect(page.locator("text=+ Nuevo")).toBeVisible({ timeout: 8_000 });
  });

  test("si hay goals, muestran el botón '+ Abonar'", async ({ page }) => {
    const abonarBtn = page.locator("text=+ Abonar").first();
    const emptyState = page.locator("text=Sin objetivos todavía");
    // Si no hay metas: OK. Si hay metas: debe haber botón Abonar
    const isEmpty = await emptyState.isVisible().catch(() => false);
    if (!isEmpty) {
      await expect(abonarBtn).toBeVisible({ timeout: 5_000 });
    }
  });

  test("si hay goals, muestran el botón '✓ Completar'", async ({ page }) => {
    const completarBtn = page.locator("text=✓ Completar").first();
    const emptyState = page.locator("text=Sin objetivos todavía");
    const isEmpty = await emptyState.isVisible().catch(() => false);
    if (!isEmpty) {
      await expect(completarBtn).toBeVisible({ timeout: 5_000 });
    }
  });

  test("abrir modal Nueva Meta y cerrar sin errores", async ({ page }) => {
    // "+ Nuevo" is the header button (always visible)
    const newBtn = page.locator("text=+ Nuevo").first();
    await newBtn.click();
    // El modal abre — esperamos algún campo
    await page.waitForTimeout(1_500);
    // Cerrar con el botón X o back
    const closeBtn = page.locator("text=✕").or(page.locator("text=Cancelar")).or(page.locator("text=×")).first();
    const hasCancelBtn = await closeBtn.isVisible().catch(() => false);
    if (hasCancelBtn) {
      await closeBtn.click();
    } else {
      await page.goBack().catch(() => {});
    }
    // La pantalla Metas debe seguir visible
    await expect(page.locator("text=Mis Objetivos").first()).toBeVisible({ timeout: 8_000 });
  });
});
