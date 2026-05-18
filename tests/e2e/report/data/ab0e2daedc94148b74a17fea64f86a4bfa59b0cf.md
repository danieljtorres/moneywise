# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 03-accounts-multi-asset.spec.ts >> Pantalla Cuentas — arquitectura multi-activo >> el total patrimonio muestra formato USD (≈ $ ... USD)
- Location: tests/e2e/03-accounts-multi-asset.spec.ts:56:7

# Error details

```
TimeoutError: page.waitForSelector: Timeout 10000ms exceeded.
Call log:
  - waiting for locator('text=💧 Activos Líquidos') to be visible

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - button "! investTotalUSD is not defined" [ref=e4] [cursor=pointer]:
    - generic [ref=e6]: "!"
    - generic [ref=e7]: investTotalUSD is not defined
    - button [ref=e8]:
      - img [ref=e10]
  - generic [ref=e15]:
    - generic [ref=e17]:
      - generic [ref=e18]:
        - generic [ref=e19]:
          - button "Dismiss error" [ref=e20] [cursor=pointer]:
            - img [ref=e21]
          - button "Minimize errors" [ref=e23] [cursor=pointer]:
            - img [ref=e24]
        - generic [ref=e27]:
          - button "Previous error" [disabled] [ref=e28]:
            - img [ref=e29]
          - generic [ref=e31]: 1/1
          - button "Next error" [disabled] [ref=e32]:
            - img [ref=e33]
      - generic [ref=e35]:
        - button "Reload application" [ref=e36] [cursor=pointer]:
          - img [ref=e37]
        - button "Copy error" [ref=e39] [cursor=pointer]:
          - img [ref=e40]
        - generic [ref=e45]:
          - img [ref=e46]
          - generic [ref=e48]: Expo 55.0.0
    - generic [ref=e49]:
      - generic [ref=e50]:
        - generic [ref=e52]: Uncaught Error
        - generic [ref=e53]: investTotalUSD is not defined
      - generic [ref=e54]:
        - generic [ref=e55]:
          - banner [ref=e56]:
            - generic [ref=e58]:
              - img [ref=e60]
              - generic [ref=e62]: app/(tabs)/_layout.tsx (5:5)
            - button "Copy content" [ref=e63] [cursor=pointer]:
              - paragraph [ref=e64]: Open
              - img [ref=e65]
          - generic [ref=e68]:
            - generic [ref=e69]:
              - generic [ref=e71]: 3 |
              - generic [ref=e72]: export
              - generic [ref=e74]: default
              - generic [ref=e76]: function
              - generic [ref=e78]: TabsLayout
              - generic [ref=e79]: "() {"
            - generic [ref=e80]:
              - generic [ref=e82]: 4 |
              - generic [ref=e84]: return
              - generic [ref=e85]: (
            - generic [ref=e86]:
              - generic [ref=e87]: ">"
              - generic [ref=e88]: 5 |
              - generic [ref=e90]: <
              - generic [ref=e91]: Tabs
            - generic [ref=e92]:
              - generic [ref=e94]: "|"
              - generic [ref=e96]: ^
            - generic [ref=e97]:
              - generic [ref=e99]: 6 |
              - generic [ref=e100]: screenOptions
              - generic [ref=e101]: =
              - generic [ref=e102]: "{{"
            - generic [ref=e103]:
              - generic [ref=e105]: 7 |
              - generic [ref=e106]: headerShown
              - generic [ref=e107]: ":"
              - generic [ref=e109]: "false"
              - generic [ref=e110]: ","
            - generic [ref=e111]:
              - generic [ref=e113]: 8 |
              - generic [ref=e114]: tabBarStyle
              - generic [ref=e115]: ":"
              - generic [ref=e116]: "{ display"
              - generic [ref=e117]: ":"
              - generic [ref=e119]: "\"none\""
              - generic [ref=e120]: "}"
              - generic [ref=e121]: ","
        - generic [ref=e122]:
          - banner [ref=e123]:
            - generic [ref=e125]:
              - img [ref=e127]
              - generic [ref=e129]: app/(tabs)/accounts.tsx (247:14)
            - button "Copy content" [ref=e130] [cursor=pointer]:
              - paragraph [ref=e131]: Open
              - img [ref=e132]
          - generic [ref=e135]:
            - generic [ref=e136]:
              - generic [ref=e138]: 245 |
              - generic [ref=e139]: "{investActive"
              - generic [ref=e140]: .
              - generic [ref=e141]: length
              - generic [ref=e142]: ">"
              - generic [ref=e144]: "0"
              - generic [ref=e146]: "&&"
              - generic [ref=e147]: (
            - generic [ref=e148]:
              - generic [ref=e150]: 246 |
              - generic [ref=e152]: <
              - generic [ref=e153]: View
              - generic [ref=e154]: style
              - generic [ref=e155]: =
              - generic [ref=e156]: "{s"
              - generic [ref=e157]: .
              - generic [ref=e158]: "sectionSummary}"
              - generic [ref=e159]: ">"
            - generic [ref=e160]:
              - generic [ref=e161]: ">"
              - generic [ref=e162]: 247 |
              - generic [ref=e163]: "{investTotalUSD"
              - generic [ref=e164]: ">"
              - generic [ref=e166]: "0"
              - generic [ref=e168]: "&&"
              - generic [ref=e169]: (
            - generic [ref=e170]:
              - generic [ref=e172]: "|"
              - generic [ref=e174]: ^
            - generic [ref=e175]:
              - generic [ref=e177]: 248 |
              - generic [ref=e179]: <
              - generic [ref=e180]: View
              - generic [ref=e181]: style
              - generic [ref=e182]: =
              - generic [ref=e183]: "{s"
              - generic [ref=e184]: .
              - generic [ref=e185]: "sectionSummaryPill}"
              - generic [ref=e186]: ">"
            - generic [ref=e187]:
              - generic [ref=e189]: 249 |
              - generic [ref=e191]: <
              - generic [ref=e192]: Text
              - generic [ref=e193]: style
              - generic [ref=e194]: =
              - generic [ref=e195]: "{s"
              - generic [ref=e196]: .
              - generic [ref=e197]: "sectionSummaryLabel}"
              - generic [ref=e198]: ">"
              - generic [ref=e199]: Total
              - generic [ref=e201]: USD
              - generic [ref=e202]: <
              - generic [ref=e203]: /
              - generic [ref=e204]: Text
              - generic [ref=e205]: ">"
            - generic [ref=e206]:
              - generic [ref=e208]: 250 |
              - generic [ref=e210]: <
              - generic [ref=e211]: Text
              - generic [ref=e212]: style
              - generic [ref=e213]: =
              - generic [ref=e214]: "{s"
              - generic [ref=e215]: .
              - generic [ref=e216]: "sectionSummaryValue}"
              - generic [ref=e217]: ">"
              - generic [ref=e218]: "{hideBalances"
              - generic [ref=e219]: "?"
              - generic [ref=e221]: "\"••••••\""
              - generic [ref=e223]: ":"
              - generic [ref=e224]: formatAmount(investTotalUSD
              - generic [ref=e225]: ","
              - generic [ref=e227]: "\"USD\""
              - generic [ref=e228]: ")}"
              - generic [ref=e229]: <
              - generic [ref=e230]: /
              - generic [ref=e231]: Text
              - generic [ref=e232]: ">"
        - generic [ref=e233]:
          - generic [ref=e234]:
            - generic [ref=e235]:
              - img [ref=e236]
              - heading "Component Stack" [level=3] [ref=e238]
              - generic [ref=e239]: "37"
            - button "Show 35 ignored-listed frames" [ref=e240] [cursor=pointer]:
              - generic "Show 35 ignored-listed frames" [ref=e241]:
                - generic [ref=e242]: Show 35 ignored-listed frames
                - img [ref=e243]
          - generic [ref=e247]:
            - generic [ref=e249] [cursor=pointer]:
              - code [ref=e250]: WrappedScreenComponent
              - code [ref=e251]: node_modules/expo-router/build/useScreens.js:194:16
            - generic [ref=e253] [cursor=pointer]:
              - code [ref=e254]: BaseRoute
              - code [ref=e255]: node_modules/expo-router/build/useScreens.js:239:13
            - generic [ref=e257] [cursor=pointer]:
              - code [ref=e258]: SceneView
              - code [ref=e259]: node_modules/@react-navigation/core/lib/module/SceneView.js:139:72
            - generic [ref=e261] [cursor=pointer]:
              - code [ref=e262]: render
              - code [ref=e263]: node_modules/@react-navigation/core/lib/module/useDescriptors.js:108:36
        - generic [ref=e264]:
          - generic [ref=e265]:
            - generic [ref=e266]:
              - img [ref=e267]
              - heading "Call Stack" [level=3] [ref=e269]
              - generic [ref=e270]: "14"
            - button "Show 13 ignored-listed frames" [ref=e271] [cursor=pointer]:
              - generic "Show 13 ignored-listed frames" [ref=e272]:
                - generic [ref=e273]: Show 13 ignored-listed frames
                - img [ref=e274]
          - generic [ref=e280] [cursor=pointer]:
            - code [ref=e281]: AccountsScreen
            - code [ref=e282]: app/(tabs)/accounts.tsx:247:14
```

# Test source

```ts
  1  | import { Page } from "@playwright/test";
  2  | 
  3  | /** Wait until the app's loading splash disappears and a key screen element appears. */
  4  | export async function waitForAppReady(page: Page) {
  5  |   // The splash/loading screen should disappear once runMigrations + seedInitialData complete.
  6  |   // We wait for the BottomNav icon "🏠" which is always visible on the home screen.
  7  |   await page.waitForSelector("text=🏠", { timeout: 25_000 });
  8  | }
  9  | 
  10 | /** Navigate to the Accounts tab via the BottomNav. */
  11 | export async function goToAccounts(page: Page) {
  12 |   await page.click("text=Cuentas", { timeout: 10_000 });
> 13 |   await page.waitForSelector("text=💧 Activos Líquidos", { timeout: 10_000 });
     |              ^ TimeoutError: page.waitForSelector: Timeout 10000ms exceeded.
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