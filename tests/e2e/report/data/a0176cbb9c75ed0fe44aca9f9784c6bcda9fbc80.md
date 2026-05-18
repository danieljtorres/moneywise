# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 05-manage-assets.spec.ts >> Settings → Activos y Divisas >> buscar un crypto en el campo muestra resultados de CoinGecko (o no crashea)
- Location: tests/e2e/05-manage-assets.spec.ts:61:7

# Error details

```
TimeoutError: page.waitForSelector: Timeout 8000ms exceeded.
Call log:
  - waiting for locator('text=Activos y Divisas') to be visible

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e12]:
    - generic [ref=e14]:
      - generic [ref=e15]: Mis Finanzas
      - generic [ref=e16]: domingo, 17 de mayo
    - generic [ref=e19]:
      - generic [ref=e20]:
        - generic [ref=e22] [cursor=pointer]: 💧 Activos Líquidos
        - generic [ref=e24] [cursor=pointer]: 📈 Inversiones
      - generic [ref=e25]:
        - generic [ref=e26]:
          - generic [ref=e27]: 🇦🇷 ARS
          - generic [ref=e29]:
            - generic [ref=e30] [cursor=pointer]:
              - generic [ref=e31]:
                - generic [ref=e32]: Banco Santander ARS
                - generic [ref=e33]: 🏦
              - generic [ref=e34]: ARS 0
              - generic [ref=e35]: Daniel
            - generic [ref=e36] [cursor=pointer]:
              - generic [ref=e37]:
                - generic [ref=e38]: Cuenta Alejandra ARS
                - generic [ref=e39]: 🏦
              - generic [ref=e40]: ARS 0
              - generic [ref=e41]: Alejandra
            - generic [ref=e42] [cursor=pointer]:
              - generic [ref=e43]:
                - generic [ref=e44]: Efectivo ARS
                - generic [ref=e45]: 💵
              - generic [ref=e46]: ARS 0
              - generic [ref=e47]: Daniel
            - generic [ref=e48] [cursor=pointer]:
              - generic [ref=e49]:
                - generic [ref=e50]: Visa Santander
                - generic [ref=e51]: 💳
              - generic [ref=e52]: ARS 0
              - generic [ref=e53]: Daniel
        - generic [ref=e54]:
          - generic [ref=e55]: 🇺🇸 USD
          - generic [ref=e57]:
            - generic [ref=e58] [cursor=pointer]:
              - generic [ref=e59]:
                - generic [ref=e60]: Deel USD
                - generic [ref=e61]: 🌐
              - generic [ref=e62]: USD 0
              - generic [ref=e63]: Daniel
            - generic [ref=e64] [cursor=pointer]:
              - generic [ref=e65]:
                - generic [ref=e66]: Wise USD
                - generic [ref=e67]: 🌐
              - generic [ref=e68]: USD 0
              - generic [ref=e69]: Daniel
            - generic [ref=e70] [cursor=pointer]:
              - generic [ref=e71]:
                - generic [ref=e72]: Efectivo USD
                - generic [ref=e73]: 💵
              - generic [ref=e74]: USD 0
              - generic [ref=e75]: Daniel
      - generic [ref=e76]:
        - generic [ref=e77]: Balance líquido
        - generic [ref=e78]:
          - generic [ref=e79]:
            - generic [ref=e80]: ARS
            - generic [ref=e81]: "0"
          - generic [ref=e83]:
            - generic [ref=e84]: USD
            - generic [ref=e85]: "0"
        - generic [ref=e86]: ≈ ARS 0 · ≈ USD 0 en blue
        - generic [ref=e88]: 💵 Blue $1.415 · Oficial $1.420
      - generic [ref=e89]:
        - generic [ref=e90]: Flujo · mayo de 2026
        - generic [ref=e91]:
          - generic [ref=e92]:
            - generic [ref=e93]: ↑ Ingresos del mes
            - generic [ref=e94]: ARS 0
          - generic [ref=e96]:
            - generic [ref=e97]: ↓ Egresos del mes
            - generic [ref=e98]: ARS 0
      - generic [ref=e100]:
        - generic [ref=e102] [cursor=pointer]: Todos
        - generic [ref=e104] [cursor=pointer]: Gastos
        - generic [ref=e106] [cursor=pointer]: Ingresos
        - generic [ref=e108] [cursor=pointer]: Transferencias
        - generic [ref=e110] [cursor=pointer]: Cambios
        - generic [ref=e112] [cursor=pointer]: Ajustes
      - generic [ref=e113]:
        - generic [ref=e114]:
          - generic [ref=e115]: Ajustes
          - generic [ref=e117] [cursor=pointer]: Ver todos →
        - generic [ref=e119]: No hay movimientos.
    - generic [ref=e120]:
      - generic [ref=e121] [cursor=pointer]:
        - generic [ref=e122]: 🏠
        - generic [ref=e123]: Inicio
      - generic [ref=e124] [cursor=pointer]:
        - generic [ref=e125]: 🏦
        - generic [ref=e126]: Cuentas
      - generic [ref=e127] [cursor=pointer]:
        - generic [ref=e128]: 📊
        - generic [ref=e129]: Análisis
      - generic [ref=e131] [cursor=pointer]: +
      - generic [ref=e132] [cursor=pointer]:
        - generic [ref=e133]: 💳
        - generic [ref=e134]: Deudas
      - generic [ref=e135] [cursor=pointer]:
        - generic [ref=e136]: 🎯
        - generic [ref=e137]: Metas
      - generic [ref=e138] [cursor=pointer]:
        - generic [ref=e139]: ⚙️
        - generic [ref=e140]: Ajustes
  - generic:
    - img
```

# Test source

```ts
  1  | /**
  2  |  * Suite 5 — Settings → Activos y Divisas (manage-assets)
  3  |  * Verifica que la pantalla de gestión de activos sea accesible desde Settings
  4  |  * y que muestre los elementos clave: buscador de crypto, sección FIAT, stablecoins.
  5  |  */
  6  | import { test, expect } from "@playwright/test";
  7  | import { waitForAppReady, openSettings } from "./helpers";
  8  | 
  9  | test.describe("Settings → Activos y Divisas", () => {
  10 |   test.beforeEach(async ({ page }) => {
  11 |     await page.goto("/");
  12 |     await waitForAppReady(page);
  13 |     await openSettings(page);
  14 |     // La pantalla de Settings muestra el row "Activos y Divisas"
> 15 |     await page.waitForSelector("text=Activos y Divisas", { timeout: 8_000 });
     |                ^ TimeoutError: page.waitForSelector: Timeout 8000ms exceeded.
  16 |   });
  17 | 
  18 |   test("el row 'Activos y Divisas' está visible en Settings", async ({ page }) => {
  19 |     await expect(page.locator("text=Activos y Divisas").first()).toBeVisible();
  20 |   });
  21 | 
  22 |   test("navegando a manage-assets muestra el header 'Activos y Divisas'", async ({ page }) => {
  23 |     await page.click("text=Activos y Divisas");
  24 |     await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
  25 |     await expect(page.locator("text=Activos y Divisas").first()).toBeVisible();
  26 |   });
  27 | 
  28 |   test("manage-assets muestra el campo de búsqueda de crypto", async ({ page }) => {
  29 |     await page.click("text=Activos y Divisas");
  30 |     await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
  31 |     // El placeholder del input de búsqueda
  32 |     await expect(
  33 |       page.locator("input[placeholder*='Bitcoin']").or(
  34 |         page.locator("input[placeholder*='Buscar']")
  35 |       )
  36 |     ).toBeVisible();
  37 |   });
  38 | 
  39 |   test("manage-assets muestra el botón Actualizar", async ({ page }) => {
  40 |     await page.click("text=Activos y Divisas");
  41 |     await page.waitForSelector("text=Actualizar", { timeout: 8_000 });
  42 |     await expect(page.locator("text=Actualizar")).toBeVisible();
  43 |   });
  44 | 
  45 |   test("manage-assets lista los assets FIAT (ARS, USD, EUR)", async ({ page }) => {
  46 |     await page.click("text=Activos y Divisas");
  47 |     await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
  48 |     await expect(page.locator("text=ARS").first()).toBeVisible();
  49 |     await expect(page.locator("text=USD").first()).toBeVisible();
  50 |     await expect(page.locator("text=EUR").first()).toBeVisible();
  51 |   });
  52 | 
  53 |   test("manage-assets lista los stablecoins (USDT, USDC, DAI)", async ({ page }) => {
  54 |     await page.click("text=Activos y Divisas");
  55 |     await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
  56 |     await expect(page.locator("text=USDT").first()).toBeVisible();
  57 |     await expect(page.locator("text=USDC").first()).toBeVisible();
  58 |     await expect(page.locator("text=DAI").first()).toBeVisible();
  59 |   });
  60 | 
  61 |   test("buscar un crypto en el campo muestra resultados de CoinGecko (o no crashea)", async ({ page }) => {
  62 |     await page.click("text=Activos y Divisas");
  63 |     await page.waitForSelector("text=Agregar Crypto", { timeout: 8_000 });
  64 |     const searchInput = page.locator("input[placeholder*='Bitcoin']").or(
  65 |       page.locator("input[placeholder*='Buscar']")
  66 |     );
  67 |     await searchInput.fill("Bitcoin");
  68 |     // Esperar un poco por la llamada a la API
  69 |     await page.waitForTimeout(3_000);
  70 |     // Si hay resultados muestra "+ Agregar"; si hay error de red simplemente no muestra nada
  71 |     // En cualquier caso el form NO debe crashear
  72 |     await expect(page.locator("text=Agregar Crypto")).toBeVisible();
  73 |   });
  74 | });
  75 | 
```