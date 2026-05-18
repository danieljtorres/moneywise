/**
 * Suite 1 — App Initialization
 * Verifica que la app arranque correctamente, sin spinner infinito, y que
 * las migraciones + seed corran sin errores en un contexto de browser fresco.
 */
import { test, expect } from "@playwright/test";
import { waitForAppReady } from "./helpers";

test.describe("App initialization", () => {
  test("carga la pantalla principal sin quedarse en el spinner de carga", async ({ page }) => {
    await page.goto("/");
    // Si el bug de _layout.tsx reapareciera, este selector nunca aparecería
    await waitForAppReady(page);
    await expect(page.locator("text=Mis Finanzas")).toBeVisible();
  });

  test("no muestra pantalla de error de inicialización", async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    // El error screen muestra "Error de inicialización"
    await expect(page.locator("text=Error de inicialización")).not.toBeVisible();
  });

  test("el BottomNav tiene los 6 destinos visibles", async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    for (const label of ["Inicio", "Cuentas", "Análisis", "Tarjetas", "Deudas", "Metas"]) {
      await expect(page.locator(`text=${label}`).first()).toBeVisible();
    }
    // Ajustes ya no está en el bottom nav, sino en el header del home
    await expect(page.locator("text=⚙️")).toBeVisible();
  });

  test("el botón FAB (+) central está visible en el home", async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    // FAB shows "+" text
    const fab = page.locator("text=+").first();
    await expect(fab).toBeVisible();
  });
});
