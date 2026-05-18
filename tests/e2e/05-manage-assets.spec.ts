/**
 * Suite 5 — Settings → Activos y Divisas (manage-assets)
 * Verifica que la pantalla de gestión de activos sea accesible desde Settings
 * y que muestre los elementos clave: buscador de crypto, sección FIAT, stablecoins.
 */
import { test, expect } from "@playwright/test";
import { waitForAppReady, openSettings } from "./helpers";

test.describe("Settings → Activos y Divisas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    await openSettings(page);
    // La pantalla de Settings muestra el row "Activos y Divisas"
    await page.waitForSelector("text=Activos y Divisas", { timeout: 8_000 });
  });

  test("el row 'Activos y Divisas' está visible en Settings", async ({ page }) => {
    await expect(page.locator("text=Activos y Divisas").first()).toBeVisible();
  });

  test("navegando a manage-assets muestra el header 'Activos y Divisas'", async ({ page }) => {
    await page.click("text=Activos y Divisas");
    await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
    // Use .last() — the settings row is also "Activos y Divisas" but hidden behind the modal
    await expect(page.locator("text=Activos y Divisas").last()).toBeVisible();
  });

  test("manage-assets muestra el campo de búsqueda de crypto", async ({ page }) => {
    await page.click("text=Activos y Divisas");
    await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
    // El placeholder del input de búsqueda
    await expect(
      page.locator("input[placeholder*='Bitcoin']").or(
        page.locator("input[placeholder*='Buscar']")
      )
    ).toBeVisible();
  });

  test("manage-assets muestra el botón Actualizar", async ({ page }) => {
    await page.click("text=Activos y Divisas");
    await page.waitForSelector("text=Actualizar", { timeout: 8_000 });
    await expect(page.locator("text=Actualizar")).toBeVisible();
  });

  test("manage-assets lista los assets FIAT (ARS, USD, EUR)", async ({ page }) => {
    await page.click("text=Activos y Divisas");
    await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
    // Use .last() — home screen transactions have hidden ARS/USD/EUR labels that appear first in DOM
    await expect(page.locator("text=ARS").last()).toBeVisible();
    await expect(page.locator("text=USD").last()).toBeVisible();
    await expect(page.locator("text=EUR").last()).toBeVisible();
  });

  test("manage-assets lista los stablecoins (USDT, USDC, DAI)", async ({ page }) => {
    await page.click("text=Activos y Divisas");
    await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
    // Stablecoins are below the fold in the ScrollView; scroll them into view first
    await page.locator("text=USDT").last().scrollIntoViewIfNeeded();
    await expect(page.locator("text=USDT").last()).toBeVisible({ timeout: 5_000 });
    await expect(page.locator("text=USDC").last()).toBeVisible({ timeout: 5_000 });
    await expect(page.locator("text=DAI").last()).toBeVisible({ timeout: 5_000 });
  });

  test("buscar un crypto en el campo muestra resultados de CoinGecko (o no crashea)", async ({ page }) => {
    await page.click("text=Activos y Divisas");
    await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
    const searchInput = page.locator("input[placeholder*='Bitcoin']").or(
      page.locator("input[placeholder*='Buscar']")
    );
    await searchInput.fill("Bitcoin");
    // Esperar un poco por la llamada a la API
    await page.waitForTimeout(3_000);
    // Si hay resultados muestra "+ Agregar"; si hay error de red simplemente no muestra nada
    // En cualquier caso el form NO debe crashear
    await expect(page.locator("text=Agregar Crypto")).toBeVisible();
  });
});
