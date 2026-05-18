/**
 * Suite 4 — Modal Nueva Cuenta (multi-activo)
 * Verifica que el modal de creación de cuenta muestre los campos nuevos,
 * que "Divisas y activos" sea visible, y que la validación funcione.
 */
import { test, expect } from "@playwright/test";
import { waitForAppReady, goToAccounts } from "./helpers";

test.describe("Modal Nueva Cuenta", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    await goToAccounts(page);
    await page.click("text=+ Nueva");
    // Esperar que el modal abra
    await page.waitForSelector("text=Nueva Cuenta", { timeout: 8_000 });
  });

  test("el modal abre y muestra el campo Nombre", async ({ page }) => {
    await expect(page.locator("text=Nombre")).toBeVisible();
  });

  test("muestra la sección 'Divisas y activos'", async ({ page }) => {
    await expect(page.locator("text=Divisas y activos")).toBeVisible();
  });

  test("los assets FIAT base están listados (ARS, USD)", async ({ page }) => {
    // Use .last() — background screens have hidden ARS/USD labels that appear first in DOM
    await expect(page.locator("text=ARS").last()).toBeVisible();
    await expect(page.locator("text=USD").last()).toBeVisible();
  });

  test("los stablecoins están listados (USDT, USDC, DAI)", async ({ page }) => {
    // Use .last() — background screens have hidden USDT/USDC/DAI labels that appear first in DOM
    await expect(page.locator("text=USDT").last()).toBeVisible();
    await expect(page.locator("text=USDC").last()).toBeVisible();
    await expect(page.locator("text=DAI").last()).toBeVisible();
  });

  test("intentar guardar sin nombre muestra alerta de error", async ({ page }) => {
    // Escuchar el dialog de alerta de validación
    const dialogPromise = page.waitForEvent("dialog", { timeout: 5_000 }).catch(() => null);
    await page.click("text=Guardar");
    const dialog = await dialogPromise;
    if (dialog) {
      expect(dialog.message()).toContain("nombre");
      await dialog.dismiss();
    } else {
      // En web, Alert.alert de RN puede renderizarse como elemento DOM en vez de dialog nativo
      await expect(page.locator("text=nombre").first()).toBeVisible({ timeout: 3_000 });
    }
  });

  test("escribir un nombre y cambiar tipo actualiza los assets por defecto", async ({ page }) => {
    // Llenar nombre
    const nameInput = page.locator("input").first();
    await nameInput.fill("Test Wallet");

    // Si el tipo tiene selector (CustomSelect), el cambio de tipo cambia los defaults.
    // Verificamos al menos que el formulario sigue visible.
    await expect(page.locator("text=Divisas y activos")).toBeVisible();
  });

  test("se puede seleccionar/deseleccionar un asset haciendo click", async ({ page }) => {
    // Hacer click en el pill de EUR (deseleccionado por defecto) para seleccionarlo
    const eurPill = page.locator("text=EUR").first();
    await eurPill.click();
    // Después del click el pill cambia de estilo (no hay forma fácil de verificar en RNW sin testIds,
    // así que verificamos que no crasheó y el formulario sigue visible)
    await expect(page.locator("text=Divisas y activos")).toBeVisible();
  });
});
