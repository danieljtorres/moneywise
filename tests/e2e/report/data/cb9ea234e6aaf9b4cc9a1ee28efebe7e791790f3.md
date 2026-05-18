# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-init.spec.ts >> App initialization >> el BottomNav tiene los 6 destinos visibles
- Location: tests/e2e/01-init.spec.ts:24:7

# Error details

```
TimeoutError: page.waitForSelector: Timeout 25000ms exceeded.
Call log:
  - waiting for locator('text=🏠') to be visible

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - generic [ref=e4]:
      - generic [ref=e5]: Error al inicializar
      - generic [ref=e6]: Failed to run the query 'INSERT INTO holders (id, name, color, is_active, created_at, updated_at) VALUES ('holder-shared', 'Shared', '#F59E0B', 1, ?, ?)'
    - generic:
      - img
  - 'button "! [init] DrizzleError: Failed to run the q" [ref=e8] [cursor=pointer]':
    - generic [ref=e10]: "!"
    - generic [ref=e11]: "[init] DrizzleError: Failed to run the q"
    - button [ref=e12]:
      - img [ref=e14]
```

# Test source

```ts
  1  | import { Page } from "@playwright/test";
  2  | 
  3  | /** Wait until the app's loading splash disappears and a key screen element appears. */
  4  | export async function waitForAppReady(page: Page) {
  5  |   // The splash/loading screen should disappear once runMigrations + seedInitialData complete.
  6  |   // We wait for the BottomNav icon "🏠" which is always visible on the home screen.
> 7  |   await page.waitForSelector("text=🏠", { timeout: 25_000 });
     |              ^ TimeoutError: page.waitForSelector: Timeout 25000ms exceeded.
  8  | }
  9  | 
  10 | /** Navigate to the Accounts tab via the BottomNav. */
  11 | export async function goToAccounts(page: Page) {
  12 |   await page.click("text=Cuentas", { timeout: 10_000 });
  13 |   await page.waitForSelector("text=💧 Activos Líquidos", { timeout: 10_000 });
  14 | }
  15 | 
  16 | /** Navigate to the Goals tab via the BottomNav. */
  17 | export async function goToGoals(page: Page) {
  18 |   await page.click("text=Metas");
  19 |   await page.waitForSelector("text=Metas", { timeout: 10_000 });
  20 | }
  21 | 
  22 | /** Navigate to the Analytics tab via the BottomNav. */
  23 | export async function goToAnalytics(page: Page) {
  24 |   await page.click("text=Análisis");
  25 | }
  26 | 
  27 | /** Open Settings modal via the BottomNav "⚙️ Ajustes" button. */
  28 | export async function openSettings(page: Page) {
  29 |   await page.click("text=Ajustes");
  30 |   await page.waitForSelector("text=Ajustes", { timeout: 10_000 });
  31 | }
  32 | 
```