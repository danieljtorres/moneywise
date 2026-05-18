import { Page } from "@playwright/test";

/** Wait until the app's loading splash disappears and a key screen element appears. */
export async function waitForAppReady(page: Page) {
  // The splash/loading screen disappears once runMigrations + seedInitialData complete.
  // Wait for the home screen title "Mis Finanzas" which is unique and only visible after DB init.
  await page.waitForSelector("text=Mis Finanzas", { timeout: 45_000 });
}

/** Navigate to the Accounts tab via the BottomNav. */
export async function goToAccounts(page: Page) {
  await page.click("text=Cuentas", { timeout: 10_000 });
  // Wait for the "+ Nueva" button which only exists in the accounts screen header
  await page.waitForSelector("text=+ Nueva", { timeout: 15_000 });
}

/** Navigate to the Analytics tab via the BottomNav. */
export async function goToAnalytics(page: Page) {
  await page.click("text=Análisis");
  await page.waitForSelector("text=Análisis", { timeout: 15_000 });
}

/** Navigate to the Goals tab via the BottomNav. */
export async function goToGoals(page: Page) {
  await page.click("text=Metas");
  // Wait for the goals screen title (distinct from BottomNav label)
  await page.waitForSelector("text=Mis Objetivos", { timeout: 15_000 });
}

/** Navigate to the Cards (Tarjetas) tab via the BottomNav. */
export async function goToCards(page: Page) {
  await page.click("text=Tarjetas");
  await page.waitForSelector("text=💳 Tarjetas", { timeout: 15_000 });
}

/** Open Settings modal via the ⚙️ button in the Home header.
 *  Navigates home first if needed, then taps the gear icon in the header.
 */
export async function openSettings(page: Page) {
  // Settings icon is in the Home header — navigate there first
  await page.click("text=Inicio");
  await page.waitForSelector("text=Mis Finanzas", { timeout: 10_000 });
  await page.locator("text=⚙️").click();
  // Wait for a row that only appears inside the Settings modal
  await page.waitForSelector("text=Activos y Divisas", { timeout: 15_000 });
}
