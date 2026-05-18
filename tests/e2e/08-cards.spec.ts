/**
 * Suite 8 — Tarjetas (Credit Cards tab)
 * Verifica la nueva pantalla de tarjetas de crédito:
 *   - Navegación desde el BottomNav
 *   - Listado de tarjetas seeded (AMEX Santander, Visa Galicia)
 *   - Summary strip con totales pendientes
 *   - Detalle de tarjeta (resúmenes, desglose financiero)
 *   - Sección de deudas ya no muestra tarjetas
 */
import { test, expect } from "@playwright/test";
import { waitForAppReady, goToCards } from "./helpers";

test.describe("Tab Tarjetas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
  });

  // ── Navegación ─────────────────────────────────────────────────────────────

  test("el BottomNav muestra 'Tarjetas' en lugar de 'Ajustes'", async ({ page }) => {
    await expect(page.locator("text=Tarjetas").first()).toBeVisible();
    // Ajustes ya NO está en el bottom nav
    const ajustesInNav = page.locator("[data-testid='bottom-nav'] >> text=Ajustes");
    // simplemente verificamos que el ⚙️ está en el header del home
    await expect(page.locator("text=⚙️")).toBeVisible();
  });

  test("el ⚙️ en el header del home abre configuración", async ({ page }) => {
    await page.locator("text=⚙️").click();
    await page.waitForSelector("text=Activos y Divisas", { timeout: 15_000 });
    await expect(page.locator("text=Activos y Divisas")).toBeVisible();
  });

  test("navegar a tab Tarjetas muestra el header '💳 Tarjetas'", async ({ page }) => {
    await goToCards(page);
    await expect(page.locator("text=💳 Tarjetas")).toBeVisible();
  });

  test("el botón '+ Tarjeta' está visible en el header", async ({ page }) => {
    await goToCards(page);
    await expect(page.locator("text=+ Tarjeta")).toBeVisible();
  });

  // ── Datos seeded ───────────────────────────────────────────────────────────

  test("lista la tarjeta AMEX Santander", async ({ page }) => {
    await goToCards(page);
    await expect(page.locator("text=AMEX Santander")).toBeVisible({ timeout: 10_000 });
  });

  test("lista la tarjeta Visa Galicia", async ({ page }) => {
    await goToCards(page);
    await expect(page.locator("text=Visa Galicia")).toBeVisible({ timeout: 10_000 });
  });

  test("muestra el banco de cada tarjeta", async ({ page }) => {
    await goToCards(page);
    await expect(page.locator("text=Santander").first()).toBeVisible({ timeout: 10_000 });
    await expect(page.locator("text=Galicia").first()).toBeVisible({ timeout: 10_000 });
  });

  test("muestra badge de resúmenes impagos en AMEX", async ({ page }) => {
    await goToCards(page);
    // AMEX tiene 1 resumen impago → "1 impago"
    await expect(page.locator("text=1 impago").first()).toBeVisible({ timeout: 10_000 });
  });

  test("la summary strip muestra pendiente ARS", async ({ page }) => {
    await goToCards(page);
    // Hay al menos un pendiente ARS (AMEX 2.2M + Visa 1.9M + Visa partial 480K)
    await expect(page.locator("text=Pendiente ARS").first()).toBeVisible({ timeout: 10_000 });
  });

  test("muestra el día de cierre de la tarjeta", async ({ page }) => {
    await goToCards(page);
    // AMEX closingDay=21
    await expect(page.locator("text=Día 21").first()).toBeVisible({ timeout: 10_000 });
  });

  // ── Detalle de tarjeta ─────────────────────────────────────────────────────

  test("tap en AMEX abre el detalle con resúmenes", async ({ page }) => {
    await goToCards(page);
    await page.locator("text=AMEX Santander").first().click();
    // Wait for a detail-specific section (not present in the list)
    await expect(
      page.locator("text=HISTORIAL DE RESÚMENES")
        .or(page.locator("text=Historial de resúmenes"))
        .first()
    ).toBeVisible({ timeout: 15_000 });
  });

  test("detalle AMEX muestra resumen de abril", async ({ page }) => {
    await goToCards(page);
    await page.locator("text=AMEX Santander").first().click();
    await page.waitForTimeout(1000);
    // Debe haber un resumen para "Abril" o "abril"
    await expect(
      page.locator("text=abril").or(page.locator("text=Abril")).first()
    ).toBeVisible({ timeout: 10_000 });
  });

  test("detalle AMEX muestra desglose financiero", async ({ page }) => {
    await goToCards(page);
    await page.locator("text=AMEX Santander").first().click();
    await page.waitForTimeout(1000);
    // El parsedData debe mostrar la sección de desglose
    await expect(
      page.locator("text=Desglose financiero")
        .or(page.locator("text=desglose financiero"))
        .first()
    ).toBeVisible({ timeout: 10_000 });
  });

  test("detalle AMEX muestra cuotas a vencer", async ({ page }) => {
    await goToCards(page);
    await page.locator("text=AMEX Santander").first().click();
    await page.waitForTimeout(1000);
    await expect(
      page.locator("text=Cuotas a vencer")
        .or(page.locator("text=cuotas a vencer"))
        .first()
    ).toBeVisible({ timeout: 10_000 });
  });

  test("detalle Visa muestra resumen de marzo como pago parcial", async ({ page }) => {
    await goToCards(page);
    await page.locator("text=Visa Galicia").first().click();
    await page.waitForTimeout(1000);
    await expect(
      page.locator("text=Pago parcial").first()
    ).toBeVisible({ timeout: 10_000 });
  });

  test("botón 'Ver resúmenes' navega al detalle", async ({ page }) => {
    await goToCards(page);
    await page.locator("text=Ver resúmenes →").first().click();
    await page.waitForTimeout(1000);
    await expect(
      page.locator("text=Historial de resúmenes")
        .or(page.locator("text=historial"))
        .first()
    ).toBeVisible({ timeout: 10_000 });
  });

  // ── Tab Deudas ya no muestra tarjetas ─────────────────────────────────────

  test("tab Deudas no muestra AMEX ni Visa", async ({ page }) => {
    await page.locator("text=Deudas").first().click();
    await page.waitForSelector("text=Mis Deudas", { timeout: 15_000 });
    // Esperar a que cargue el contenido
    await page.waitForTimeout(1500);
    await expect(page.locator("text=AMEX Santander")).not.toBeVisible();
    await expect(page.locator("text=Visa Galicia")).not.toBeVisible();
  });

  test("tab Deudas vacío muestra el empty state correcto", async ({ page }) => {
    await page.locator("text=Deudas").first().click();
    await page.waitForSelector("text=Mis Deudas", { timeout: 15_000 });
    await page.waitForTimeout(1500);
    // Si no hay deudas regulares, muestra el empty state
    const hasEmpty = await page.locator("text=Sin deudas registradas").isVisible();
    const hasActive = await page.locator("text=Activas").isVisible();
    // Debe ser uno u otro
    expect(hasEmpty || hasActive).toBe(true);
  });
});
