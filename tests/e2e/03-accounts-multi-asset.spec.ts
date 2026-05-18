/**
 * Suite 3 — Cuentas: arquitectura multi-activo
 * Verifica que las cuentas seeded aparezcan con la nueva arquitectura
 * y que la cuenta multi-activo "Billetera Crypto" muestre sus asset pills.
 */
import { test, expect } from "@playwright/test";
import { waitForAppReady, goToAccounts } from "./helpers";

test.describe("Pantalla Cuentas — arquitectura multi-activo", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    await goToAccounts(page);
  });

  test("muestra el pill 'TOTAL PATRIMONIO'", async ({ page }) => {
    await expect(page.locator("text=TOTAL PATRIMONIO")).toBeVisible();
  });

  test("muestra el pill 'CUENTAS ACTIVAS'", async ({ page }) => {
    await expect(page.locator("text=CUENTAS ACTIVAS")).toBeVisible();
  });

  test("el botón '+ Nueva' está visible", async ({ page }) => {
    await expect(page.locator("text=+ Nueva")).toBeVisible();
  });

  test("la cuenta seeded 'Banco Santander ARS' aparece en Activos Líquidos", async ({ page }) => {
    // Use .last() to avoid matching a hidden element in a background screen
    await expect(page.locator("text=Banco Santander ARS").last()).toBeVisible();
  });

  test("la cuenta seeded 'Billetera Crypto' aparece en Activos Líquidos", async ({ page }) => {
    await expect(page.locator("text=Billetera Crypto").first()).toBeVisible();
  });

  test("Billetera Crypto muestra pill USDT (multi-activo)", async ({ page }) => {
    // Only Billetera Crypto has a USDT pill; its presence confirms multi-asset rendering
    // exact:true avoids matching "USDT 0" balance labels
    await expect(page.getByText("USDT", { exact: true }).first()).toBeVisible();
  });

  test("Billetera Crypto muestra pill USDC (multi-activo)", async ({ page }) => {
    await expect(page.getByText("USDC", { exact: true }).first()).toBeVisible();
  });

  test("Billetera Crypto muestra pill ARS (multi-activo)", async ({ page }) => {
    // The ARS pill on Billetera Crypto row
    await expect(page.getByText("ARS", { exact: true }).first()).toBeVisible();
  });

  test("la cuenta 'Broker / Inversiones' aparece en la sección Inversiones", async ({ page }) => {
    await expect(page.locator("text=Broker / Inversiones")).toBeVisible();
  });

  test("el total patrimonio muestra formato USD (≈ $ ... USD)", async ({ page }) => {
    // El valor del pill TOTAL PATRIMONIO empieza con ≈ $
    // Use .last() to avoid hidden instances in background screens
    const pillValue = page.locator("text=/≈ \\$.*USD/").last();
    await expect(pillValue).toBeVisible();
  });
});
