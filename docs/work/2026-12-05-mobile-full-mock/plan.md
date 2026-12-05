# Plan: app mobile đủ mọi màn (mock)

Spec: `docs/work/2026-12-05-mobile-full-mock/spec.md`. Approved by: coordinator (người dùng uỷ quyền), 2026-12-05. Record: none.
Thực thi: worker song song theo đợt (coordinator chọn agent); mỗi task chỉ sửa file trong cột "Sở hữu" của nó.

**Goal:** app Expo có đủ màn §4 của spec, dữ liệu giả qua TanStack Query, auth thật giữ nguyên.
**Architecture:** `(app)` là Stack chứa `(tabs)` (NativeTabs 5 tab) và mọi màn chi tiết; route và chỗ giữ màn có từ task 1; dữ liệu giả theo
feature slice (`schemas.ts`, `mock-data.ts`, `queries.ts`), kịch bản chọn trong `/settings/dev`.
**Tech stack:** Expo SDK 58, expo-router 58 `NativeTabs`, TanStack Query 5, Zustand 5, Zod 4, Uniwind, gluestack v5 (vendored), victory-native 42,
react-native-svg 15, expo-symbols. Không thêm thư viện.

## Global constraints

- Không sửa: `src/lib/auth-*`, `src/lib/session.ts`, `src/stores/auth-store.ts`, `src/app/(auth)/**`, `src/screens/auth/**`, `Stack.Protected` trong `src/app/_layout.tsx`.
- Không `npx expo install`/`pnpm add` (không thư viện mới). Không `eas build`, không commit, không đổi realm, không đăng xuất trên emulator.
- Màu chỉ token (`bg-card`, `text-primary-strong`, `bg-grid`, `bg-neutral`...); chữ xanh và nền nút dùng `primary-strong`; vùng chạm ≥ 48 dp (`min-h-12`).
- Cỡ chữ: 30/24/18/16/14/12 (`text-3xl` tiêu đề màn, `text-2xl` headline và số lớn, `text-lg` tiêu đề thẻ, `text-base` hàng, `text-sm` phụ, `text-xs` eyebrow in hoa).
- Tiền phụ gọn bằng `formatMoneyShort` (task 2): vi `842k đ`, `1,3tr đ`; tiền đủ bằng `formatCurrency` có sẵn.
- Chuỗi hiển thị qua i18n; mỗi task chỉ sửa file vùng của mình `src/i18n/locales/areas/<area>.{en,vi}.json` (cùng khoá hai ngôn ngữ).
  Không task nào sau task 1 sửa `src/i18n/locales/en.json`/`vi.json`.
- Tên thiết bị, tiêu đề cảnh báo, nhãn gợi ý kế hoạch trong mock là dữ liệu tiếng Việt (không dịch).
- Màn dữ liệu: `homeQuery` null → `<NoHome />`; `isPending` → `LoadingState`; `isError` → `ErrorState`; rỗng → `EmptyState`.
  `home.role === 'viewer'` ẩn thao tác ghi; `home.detail === 'daily'` ẩn số W và lượt chạy.
- Ảnh duyệt `docs/mockups-mobile/shots/{now,money,wappi-screen,devices}-*.png` là chuẩn bố cục; mục cuối _direction.md sửa: không mic, không nút điều khiển thiết bị.

## Kiểm chung (mọi task)

| Bước | Lệnh | Đạt |
|---|---|---|
| Test của mình | `pnpm exec jest <thư mục sở hữu>` | xanh |
| Lint, format của mình | `pnpm exec eslint --max-warnings 0 <file>` và `pnpm exec prettier --check <file>` | 0 lỗi |
| Typecheck | `pnpm exec tsc --noEmit` | lỗi chỉ được nằm ở thư mục của worker khác đang làm (ghi tên file vào báo cáo) |
| Mở màn | `adb -s emulator-5554 shell am start -a android.intent.action.VIEW -d "wattprint-dev://<route>" com.dafoggo.wattprint.dev` | màn đúng hiện ra |
| Tải bundle (nếu app chưa nối Metro) | `adb -s emulator-5554 shell "am start -p com.dafoggo.wattprint.dev -a android.intent.action.VIEW -d 'wattprint-dev://?__expo_url=http%3A%2F%2F10.0.2.2%3A11094&__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1'"` | app chạy bundle mới |
| Theme | Giao diện = Hệ thống trong Cài đặt, rồi `adb -s emulator-5554 shell cmd uimode night yes` / `no` | đổi sáng/tối |
| Chụp | `adb -s emulator-5554 exec-out screencap -p > docs/work/2026-12-05-mobile-full-mock/shots/t<N>-<màn>-<light\|dark>.png` ngay sau khi mở deep link | ảnh đúng màn |
| Log | `adb -s emulator-5554 logcat -c` trước, `adb -s emulator-5554 logcat -d ReactNativeJS:V *:S` sau | không dòng `E` |
| Kịch bản | mở `wattprint-dev://settings/dev`, chọn kịch bản, mở lại màn | trạng thái đúng §5 spec |
| Chữ | đếm từ màn đầu bản vi | ≤ bảng §3 spec; ghi số vào báo cáo |

Metro dùng chung cổng 11094 (đang chạy; nếu không: `npx expo start --dev-client --port 11094`). Hết phiên đăng nhập trên emulator: dừng, báo coordinator.
`pnpm format:check && pnpm check` đầy đủ chạy cuối mỗi đợt (coordinator hoặc task 12), không chạy khi worker khác đang sửa.

## Đợt và sở hữu

| Đợt | Task | Chạy song song với |
|---|---|---|
| A | 1 Khung | — |
| B | 2 Dữ liệu chung, 3 Khối giao diện | nhau |
| C | 4 Đang dùng, 5 Tiền điện + Hoá đơn, 6 Kế hoạch, 7 Thống kê, 8 Thiết bị, 9 Cảnh báo, 10 Wappi, 11 Cài đặt | nhau |
| D | 12 Soát cuối + docs | — |

## Bảng route (task 1 tạo tất cả; task sau chỉ sửa screen)

Route trong `src/app/(app)/`; route mỏng: đọc param bằng `useLocalSearchParams`, render screen.

| Route file | URL | Screen (module → export, props) | Chủ |
|---|---|---|---|
| `(tabs)/index.tsx` | `/` | `@/screens/now` → `Now` | 4 |
| `(tabs)/money.tsx` | `/money` | `@/screens/money` → `Money` | 5 |
| `(tabs)/wappi.tsx` | `/wappi` | `@/screens/wappi` → `Wappi` | 10 |
| `(tabs)/stats.tsx` | `/stats` | `@/screens/stats` → `Stats` | 7 |
| `(tabs)/devices.tsx` | `/devices` | `@/screens/devices` → `Devices` | 8 |
| `devices/[id].tsx` | `/devices/:id` | @/screens/devices/detail → `DeviceDetail({ id: string })` | 8 |
| `bill/index.tsx` | `/bill` | `@/screens/bill` → `Bill` | 5 |
| `bill/history.tsx` | `/bill/history` | @/screens/bill/history → `BillHistory` | 5 |
| `plan/index.tsx` | `/plan?pick=` | `@/screens/plan` → `Plan({ pick?: string })` | 6 |
| `plan/history.tsx` | `/plan/history` | @/screens/plan/history → `PlanHistory` | 6 |
| `plan/[id].tsx` | `/plan/:id` | @/screens/plan/record → `PlanRecord({ id: string })` | 6 |
| `alerts/index.tsx` | `/alerts` | `@/screens/alerts` → `Alerts` | 9 |
| `alerts/new.tsx` (formSheet) | `/alerts/new?device=` | @/screens/alerts/new → `NewAlert({ device?: string })` | 9 |
| `stats/peers.tsx` | `/stats/peers` | @/screens/stats/peers → `Peers` | 7 |
| `stats/standby.tsx` | `/stats/standby` | @/screens/stats/standby → `Standby` | 7 |
| `stats/rooms.tsx` | `/stats/rooms` | @/screens/stats/rooms → `Rooms` | 7 |
| `settings/index.tsx` | `/settings` | `@/screens/settings` → `Settings` | 11 |
| `settings/home.tsx` | `/settings/home` | @/screens/settings/home → `HomeSettings` | 11 |
| `settings/account.tsx` | `/settings/account` | @/screens/settings/account → `AccountSettings` | 11 |
| `settings/notifications.tsx` | `/settings/notifications` | @/screens/settings/notifications → `NotificationSettings` | 11 |
| `settings/privacy.tsx` | `/settings/privacy` | @/screens/settings/privacy → `PrivacySettings` | 11 |
| `settings/privacy-log.tsx` (formSheet) | `/settings/privacy-log` | @/screens/settings/privacy-log → `PrivacyLog` | 11 |
| `settings/dev.tsx` | `/settings/dev` | `@/screens/settings-dev` → `SettingsDev` (`__DEV__` false: `<Redirect href="/settings" />`) | 1 |
| — | — | `@/screens/no-home` → `NoHome` (không route; tab render khi không có nhà) | 11 |

## Tasks

### Task 1: Khung (đợt A)

**Sở hữu:** `src/app/(app)/**`, `src/screens/<mọi screen ở bảng route>` (chỉ chỗ giữ), `src/screens/settings-dev/**`, `src/screens/settings/index.tsx` và test của nó (bỏ phần kiểm nền),
`src/stores/mock-scenario-store.ts`, `src/lib/mock.ts`, `src/i18n/index.ts`, `src/i18n/locales/{en,vi}.json`, `src/i18n/locales/areas/*`, `src/i18n/areas.test.ts`,
`src/global.css`, `scripts/contrast*`, `assets/images/wappi-*.png`, `docs/work/2026-12-05-mobile-full-mock/render-wappi.mjs`, xoá code cũ (dưới), docs ở cuối task.

**Interfaces (sinh ra):**
- `src/stores/mock-scenario-store.ts`: `MOCK_SCENARIOS = ['normal','loading','error','empty','noHome','daily','viewer'] as const`; `type MockScenario`;
  `useMockScenarioStore` (Zustand, không persist) state `{ scenario: MockScenario; wappiConsent: boolean; setScenario(s: MockScenario): void; setWappiConsent(v: boolean): void }`, mặc định `normal`, `false`.
- `src/lib/mock.ts`: `MOCK_NOW = new Date('2026-12-05T19:00:00+07:00')`; `mockResponse<T>(build: (s: MockScenario) => T, delayMs = 300): Promise<T>`:
  `loading` → promise không bao giờ xong; `error` → reject `new NetworkError('mock')` (`src/lib/errors.ts`); khác → `build(scenario)` sau `delayMs`.
- `SettingsDev`: chọn kịch bản (hàng có dấu chọn), đổi xong gọi `queryClient.resetQueries()`; chứa kiểm SecureStore, modal mẫu và `sample-form` chuyển từ Settings.
- i18n: `src/i18n/locales/areas/<area>.<en|vi>.json` cho area `now, money, bill, plan, stats, devices, alerts, wappi, household, privacy, notify, account, settingsHub, noHome, mock`
  (file bắt đầu `{}`; nội dung là object con, `index.ts` gộp thành `translation.<area>`). Area `mock` (task 1): nhãn kịch bản, `mock.placeholder`, nhãn chuông/ảnh đại diện.
- Tab: `(tabs)/_layout.tsx` `NativeTabs` theo thứ tự R1; icon `md`: `bolt`, `receipt_long`, Wappi `src={require('…/wappi-idle.png')}` `renderingMode="original"`, `bar_chart`, `power`; nhãn `tabs.now|money|wappi|stats|devices`.
- `(app)/_layout.tsx`: `<Stack screenOptions={{ headerShown: false }}>` với `alerts/new` và `settings/privacy-log` `presentation: 'formSheet'`.
- Token `--grid`, `--neutral` (hai theme, lấy từ docs/mockups-mobile/index.html), lớp `bg-grid`, `text-grid`, `bg-neutral`...
- PNG Wappi: `wappi-idle.png` 72×72, `wappi-playful.png` 288×288, `wappi-happy.png` 72×72 (khung đầu sau ~0,5 s của state `idle`, `playful`, `happy`).

**Xoá:** `src/app/(app)/(home|devices|energy|settings)/`; src/screens/home/; `src/features/devices/**` và `src/features/energy/**` trừ `features/energy/hooks/use-chart-bar-color*`;
`DeviceStatesProvider` khỏi layout; khoá `home`, `devices`, `energy` trong `en.json`/`vi.json`.

- [ ] Viết test đỏ: `src/lib/mock.test.ts` (normal trả `build('normal')`; error reject `NetworkError`; loading vẫn pending sau `jest.advanceTimersByTime(10_000)`; `build` nhận đúng kịch bản),
  `src/i18n/areas.test.ts` (mỗi area: en và vi cùng khoá; không area nào trùng khoá gốc của `en.json`).
- [ ] Viết `mock.ts`, store, gộp area trong `index.ts`; chạy test xanh.
- [ ] Xoá code cũ, tạo cây route và chỗ giữ (`<EmptyState title={t('mock.placeholder')} />` kèm tên màn), sửa test Settings.
- [ ] Token: thêm vào cả hai khối theme của `src/global.css`, cặp vào `PAIRS`, chạy `node scripts/contrast-report.js`, `scripts/contrast.test.ts` xanh.
- [ ] Viết `render-wappi.mjs` (chạy bằng node, import `@bible-strong/avatar-core` và `sharp` theo đường dẫn tuyệt đối trong `wattprint-nextjs/node_modules/.pnpm`), sinh 3 PNG.
- [ ] Emulator: mở từng URL ở bảng route (kể cả `/devices/x`, `/stats/peers`, `/settings/dev`) → đúng chỗ giữ; `/energy` → màn 404; tab bar 5 tab, Wappi có màu, sáng và tối; đổi kịch bản không crash; đăng nhập vẫn còn.
- [ ] Docs cùng thay đổi: `AGENTS.md` (Routes: tab file phẳng trong `(app)/(tabs)`, màn chi tiết trong Stack của `(app)`; EAS: tab đầu là Đang dùng), `docs/architecture.md` (cây route, kịch bản mock),
  `docs/design-system.md` (token `grid`/`neutral` và bảng tương phản, mục Headers and tab bar), `README.md` Decisions (Wappi PNG, Actionsheet sẽ thêm ở task 3).

Standards: `.claude/rules/ui.md`, `.claude/rules/state.md`, `.claude/rules/data-layer.md`.

### Task 2: Dữ liệu chung (đợt B)

**Sở hữu:** `src/features/{devices,billing,energy,alerts,plan,household}/{schemas.ts,mock-data.ts,queries.ts,*-selectors.ts,*.test.ts}`, `src/lib/format.ts` (+test),
`src/screens/app-header/**`, `src/screens/shared/**`, `src/screens/mock-consistency.test.ts`.

**Interfaces (sinh ra; mọi `queryOptions` dùng `mockResponse`; key factory `<feature>Keys`):**
- `household`: `homeQuery` → `Home | null`, `Home = { id; name: string; role: 'owner'|'member'|'viewer'; detail: 'hourly'|'daily'; isDemo: boolean; province: string | null }`.
  `noHome` → null; `viewer` → role viewer, isDemo true; `daily` → detail daily. Tên nhà "Thảo Điền".
- `billing`: `Tier = { index: 1..6; fromKwh: number; toKwh: number | null; price: number }` (đ/kWh chưa VAT, chép từ migration ở spec);
  `currentBillQuery` → `{ periodStart; periodEnd; day: 21; days: 30; kwhToDate; costToDate; forecastKwh; forecastCost; forecastLow; forecastHigh; tier; nextTier: { index; date } | null; vatRate: 0.08; previousSameDayCost; missingData: boolean; tiers: Tier[] }`;
  `pastBillsQuery` → `{ periodStart; periodEnd; kwh; cost }[]` (6 kỳ, mới nhất cuối, "Kỳ trước 1,18tr đ").
  `bill-selectors.ts`: `costOf(kwh: number, tiers: Tier[], vatRate: number): number`, `tierOf(kwh: number, tiers: Tier[]): number`, `forecastKwh(kwhToDate: number, day: number, days: number): number`.
- `devices`: `DeviceType = 'ac'|'water_heater'|'fridge'|'washer'|'rice_cooker'|'tv'|'unknown'|...`; `Device = { id; name; type; room: string | null; on: boolean | null; watts: number | null; todayKwh; periodKwh; confidence: 'high'|'medium'|'low' }`;
  `devicesQuery` → `Device[]`; `deviceQuery(id)` → `Device & { dailyKwh: { date; kwh }[] (30); power24h: { at; watts }[]; cycles: { start; end; wh }[] }`, id lạ → reject `new ApiError(404, 'not_found', null)`.
  `daily` → `on`, `watts` null, `power24h`, `cycles` rỗng. `empty` → `[]`.
- `energy`: `EnergyRange = 'day'|'week'|'month'|'quarter'`; `seriesQuery(range)` → `{ points: { at; kwh }[]; previous: { at; kwh }[]; totalKwh; previousKwh }`;
  `peersQuery` → `{ deltaPct: number; percentile: number; groupSize: number; medianKwh: number }`; `standbyQuery` → `{ watts: number; daily: { date; kwh }[] }`.
- `alerts`: `alertsQuery` → `{ alerts: { id; kind: 'anomaly'|'tier'|'threshold'; title: string; at: string; deviceId: string | null; seen: boolean; feedback: 'up'|'down'|null }[]; watches: { id; label: string; status: 'active'|'broken'; deviceId: string | null }[] }`.
- `plan`: `planQuery` → `{ status: 'none'|'running'|'ended'; suggestions: { id; deviceId: string | null; kind: 'device'|'standby'; label: string; savingLow: number; savingHigh: number }[]; running: { id; startDate; endDate; target: number; saved: number; weeks: { days: { date; saved }[] }[]; devices: { deviceId; saved }[] } | null }`;
  `planHistoryQuery` → `{ id; startDate; endDate; saved; target; mine: boolean }[]`; `planRecordQuery(id)` (id lạ → `new ApiError(404, 'not_found', null)`). Mặc định `running` (ảnh Tiền điện: 18k / 41k).
- `src/lib/format.ts`: `formatMoneyShort(value: number, locale: string): string`.
- `src/screens/shared/device-money.ts`: `withMoney(devices: Device[], bill: CurrentBill): (Device & { cost: number; share: number })[]` (cost = periodKwh × costToDate / kwhToDate, làm tròn nghìn; xếp giảm dần).
- `src/screens/app-header/header-actions.tsx`: `HeaderActions()`: chuông (`RoundIconButton`, chấm `bg-destructive` khi có alert `seen === false`) → `/alerts`; ảnh đại diện chữ tắt từ `useMe` (thiếu tên: chữ đầu email) → `/settings`; nhãn a11y từ area `mock`.

- [ ] Test đỏ: `bill-selectors.test.ts` (`costOf` ở 0, đúng biên bậc, giữa bậc 6, có VAT; `tierOf` ở biên), `format.test.ts` (`842000`→`842k đ`, `1300000`→`1,3tr đ`, `1180000`→`1,18tr đ`, `950`→`950 đ`; en: `842k ₫`, `1.3M ₫`),
  `mock-consistency.test.ts` (Σ `periodKwh` thiết bị = `kwhToDate`; `costToDate = costOf(kwhToDate)`; `forecastCost = costOf(forecastKwh)`; `nextTier.index = tier + 1`; mọi `deviceId` trong alerts/plan có trong devices; số gần ảnh: costToDate trong 800k–880k, forecastCost trong 1,2–1,4tr),
  `device-money.test.ts` (tổng cost = costToDate ±1k; xếp giảm dần), `header-actions.test.tsx` (chấm hiện khi có alert chưa xem; bấm đi đúng route).
- [ ] Viết schemas, selectors, mock (parse Zod lúc nạp), queries theo interface; xanh.

Standards: `.claude/rules/data-layer.md`, `.claude/rules/ui.md` (header-actions).

### Task 3: Khối giao diện (đợt B)

**Sở hữu:** `src/components/{headline,eyebrow-card,stack-bar,segmented-control,bar-chart,device-icon}.tsx` (+test), `src/components/ui/actionsheet/**`, `src/components/ui/progress/**`,
`src/features/billing/components/tier-ladder.tsx` (+test), `README.md` mục Decisions (Actionsheet), `docs/components.md`, `docs/design-system.md` mục Component usage.

**Interfaces (sinh ra):**
- `Headline({ children })` (`text-2xl font-bold text-foreground`, `accessibilityRole="header"`), `HeadlineEm({ children })` (`text-primary-strong`); dùng với `<Trans components={{ em: <HeadlineEm /> }} />`.
- `EyebrowCard({ eyebrow: string; href?: Href; children })`: `Card` + eyebrow `text-xs uppercase text-primary-strong` + `RoundIconButton` chevron (khi có `href`, nhãn a11y = eyebrow).
- `StackBar({ segments: { key: string; value: number; tone: Tone }[]; accessibilityLabel: string })`, `Legend({ items: { key: string; label: string; value: string; tone: Tone }[] })`,
  `type Tone = 'primary-strong' | 'primary' | 'grid' | 'neutral'`.
- `SegmentedControl<T extends string>({ value: T; options: { value: T; label: string }[]; onChange: (v: T) => void })`: `accessibilityRole="tablist"`, mỗi lựa chọn `tab` + `selected`, cao 48.
- `BarChart({ bars: { key: string; value: number; label?: string; projected?: boolean; current?: boolean }[]; accessibilityLabel: string })`: `View` flex, cột `projected` viền đứt `border-dashed`, không Skia.
- `DeviceIcon({ type: string; size?: 'md' | 'lg' })`: `SymbolView` (expo-symbols) tên Material; tint qua `withUniwind` + `tintColorClassName="accent-grid"`; `unknown`/lạ → `more_horiz` trên nền `neutral`.
- `TierLadder({ tiers: { fromKwh: number; toKwh: number | null; price: number }[]; usedKwh: number; forecastKwh: number; todayLabel: string; endLabel: string; accessibilityLabel: string })`:
  react-native-svg; rộng theo kWh của bậc (bậc 6 vẽ rộng bằng bậc 5), cao theo giá; phần ≤ usedKwh `primary`, đến forecastKwh `primary/40`; mốc Hôm nay và Cuối kỳ; số bậc dưới trục bằng `Text` RN.
- `Actionsheet` hand-copy từ template Uniwind gluestack v5 (stable), ghi lệch trong README Decisions như các phần khác.
- `Progress` thêm biến thể `size: 'md' | 'lg'` (`lg` cao 12) trong `src/components/ui/progress`, ghi lệch trong README Decisions; mặc định giữ như cũ.

- [ ] Test đỏ mỗi khối: Headline có role header và Em; StackBar tỉ lệ `flexGrow` theo value, bỏ đoạn 0; SegmentedControl gọi `onChange` và đánh dấu `selected`; BarChart cột `projected` có viền đứt, không vẽ khi mọi value = 0 (trả `null`);
  DeviceIcon loại lạ ra icon mặc định; TierLadder: 6 bậc, mốc Cuối kỳ ở bậc của `forecastKwh`, `accessibilityLabel` có.
- [ ] Viết khối; xanh. Màn trình diễn tạm trong `SettingsDev` không được thêm (đó là file của task 1); kiểm trên emulator ở đợt C.

Standards: `.claude/rules/ui.md`.

### Task 4: Đang dùng (đợt C)

**Sở hữu:** `src/screens/now/**`, area `now`.
**Interfaces:** dùng `homeQuery`, `currentBillQuery`, `devicesQuery`, `planQuery`, `withMoney`, `HeaderActions`, `TierLadder`, `Headline`, `EyebrowCard`, `StackBar`/`Legend`; `ActionCard` tự viết trong src/screens/now/action-card.tsx.
Bố cục theo `shots/now-*.png`: hàng đầu chỉ `HeaderActions`; headline "Cuối kỳ ≈ {{money}}." + dòng "Sang bậc {{n}} từ {{date}}."; `TierLadder`; thẻ NÊN LÀM (gợi ý có `savingHigh` lớn nhất, nút "Lập kế hoạch" → `/plan?pick=<id>`); thẻ ĐANG BẬT (`href="/devices"`, W tổng của thiết bị `on`, `StackBar`, chú giải: thiết bị lớn nhất + "N thiết bị khác").
- [ ] Test đỏ now.test.tsx: headline có tiền dự báo dạng gọn; bấm "Lập kế hoạch" push `/plan?pick=<id>`; `daily` không có thẻ ĐANG BẬT; `noHome` render `NoHome`; `status: 'none'` + không gợi ý thì ẩn NÊN LÀM; loading/error.
- [ ] Viết; xanh. Emulator `wattprint-dev://` sáng, tối, các kịch bản; đặt cạnh `shots/now-*.png`; chữ ≤ 47.

Standards: `.claude/rules/ui.md`, `.claude/rules/data-layer.md`.

### Task 5: Tiền điện + Hoá đơn (đợt C)

**Sở hữu:** `src/screens/money/**`, `src/screens/bill/**`, `src/features/billing/components/**` trừ `tier-ladder.tsx`, area `money`, `bill`.
**Interfaces:** `currentBillQuery`, `pastBillsQuery`, `devicesQuery`, `planQuery`, `withMoney`, `SegmentedControl`, `StackBar`/`Legend`, `TierLadder`, `BarChart`, `EyebrowCard`, `Headline`.
Tiền điện theo `shots/money-*.png`: tiêu đề + `HeaderActions`; segmented Thiết bị/Bậc giá (Bậc giá: `TierLadder` + giá bậc hiện tại); thẻ tiền (3 thiết bị lớn + Còn lại; `confidence: 'low'` thêm "≈");
thẻ KẾ HOẠCH (`href="/plan"`; `status: 'none'` → "Chưa có kế hoạch" + chevron); thẻ CÁC KỲ (`href="/bill/history"`, `BarChart` 6 cột, kỳ này `projected`).
Hoá đơn (`/bill`): `DetailHeader`, dự kiến cuối kỳ + khoảng, tiến độ ngày `Progress`, `TierLadder` lớn, bảng bậc (giá, kWh, tiền), VAT, `missingData` 1 dòng, nút "Lập kế hoạch tránh bậc" → `/plan`.
Các kỳ (`/bill/history`): `BarChart` + danh sách 6 kỳ.
- [ ] Test đỏ: đổi segmented đổi hình; "≈" chỉ ở thiết bị `low`; KẾ HOẠCH đọc `saved`/`target`; `missingData` hiện dòng cảnh báo; bill history 6 hàng; empty/error/noHome.
- [ ] Viết; xanh. Emulator `/money`, `/bill`, `/bill/history`; so `shots/money-*.png`; chữ Tiền điện ≤ 46.

Standards: `.claude/rules/ui.md`, `.claude/rules/data-layer.md`.

### Task 6: Kế hoạch (đợt C)

**Sở hữu:** `src/screens/plan/**`, `src/features/plan/{components,hooks}/**`, area `plan`.
**Interfaces sinh ra:** `useStartPlan()`, `useStopPlan()` (mutation giả: `queryClient.setQueryData(planKeys.current(), ...)`, Tiền điện và Đang dùng tự thấy).
Lập: hàng gợi ý có ô chọn (tối đa 3; `pick` chọn sẵn), tổng tiết kiệm, sheet chọn ngày bắt đầu (7 ngày từ `MOCK_NOW`, `Actionsheet`), nút Bắt đầu.
Đang chạy: headline "Đã tiết kiệm {{saved}} / {{target}}.", đường cộng dồn (victory-native `CartesianChart` + `Line`, màu bằng `use-chart-bar-color`), `SegmentedControl` theo tuần, nút Dừng giữ 1 giây (`onLongPress`, `delayLongPress={1000}`).
Lịch sử: danh sách, nhãn "Mẫu" khi `mine === false`, rỗng → `EmptyState`. Bản ghi: `BarChart` tiết kiệm theo tuần, trước/sau trong lịch sử, id lạ → `EmptyState` + nút về lịch sử.
- [ ] Test đỏ: chọn quá 3 bị chặn; `pick` chọn sẵn; Bắt đầu chuyển sang chế độ chạy; Dừng chỉ khi long press; `viewer` vẫn lập được; record id lạ không crash.
- [ ] Viết; xanh. Emulator `/plan`, `/plan?pick=<id>`, `/plan/history`, `/plan/<id>`, `/plan/xyz`.

Standards: `.claude/rules/ui.md`, `.claude/rules/data-layer.md`.

### Task 7: Thống kê (đợt C)

**Sở hữu:** `src/screens/stats/**`, `src/features/energy/{components,hooks}/**`, area `stats`.
Thống kê: tiêu đề + `HeaderActions`; headline "{{Ít hơn|Nhiều hơn}} {{pct}} kỳ trước."; biểu đồ kWh tràn ngang (victory-native `Bar` cho `points`, `Line` mờ cho `previous`, nhãn trục bằng `Text` RN, `accessible` + `accessibilityLabel`);
`SegmentedControl` Ngày/Tuần/Tháng/Quý; thẻ HỘ TƯƠNG TỰ (`/stats/peers`), ĐIỆN CHỜ (`/stats/standby`), THEO PHÒNG (`/stats/rooms`, tính từ `withMoney` gom theo `room`). `daily`: ẩn khoảng Ngày, 1 dòng "Theo ngày".
Peers: thanh vị trí trong nhóm + % + cỡ nhóm. Standby: W nền, tiền/tháng (W × 720 h × giá trung bình `costToDate/kwhToDate`), `BarChart` theo ngày, nút "Giảm điện chờ" → `/plan?pick=<id gợi ý kind standby>`. Rooms: thanh ngang theo phòng.
- [ ] Test đỏ: đổi khoảng đổi query key; headline đúng dấu hơn/kém; series toàn 0 → `EmptyState`, không mount chart; rooms cộng đúng; `daily` bỏ lựa chọn Ngày.
- [ ] Viết; xanh. Emulator `/stats`, `/stats/peers`, `/stats/standby`, `/stats/rooms`; chữ ≤ 40.

Standards: `.claude/rules/ui.md`, `.claude/rules/data-layer.md`.

### Task 8: Thiết bị (đợt C)

**Sở hữu:** `src/screens/devices/**`, `src/features/devices/components/**`, area `devices`.
Danh sách theo `shots/devices-*.png`: tiêu đề + `HeaderActions` + dòng "Xếp theo tiền kỳ này."; `DeviceRow` (`DeviceIcon`, tên, dòng phụ: chấm xanh + W nếu `on`, không thì phòng hoặc "Nhiều thiết bị nhỏ" cho `unknown`; phải: tiền gọn với "≈" khi `low`, %; thanh tỉ trọng, vạch đứt khi `low`) → `/devices/<id>`.
Danh sách ≤ 12 hàng: `ScrollView`/`map` (FlashList không cần, `docs/data-fetching.md`). Chi tiết: `DetailHeader`, `DeviceIcon size="lg"`, headline "Kỳ này {{money}}.", 2 thẻ số (hôm nay kWh; đang W hoặc "Tắt"), `BarChart` 30 ngày;
dưới màn đầu: công suất 24h (victory-native `Area`), lượt chạy 24h (hàng giờ bắt đầu, thời lượng, Wh), dự báo cuối kỳ (cost × 30/21), về thiết bị (loại, phòng, độ tin cậy), nút "Theo dõi" → `/alerts/new?device=<id>`,
"Lập kế hoạch" → `/plan?pick=<id>` (chỉ khi có gợi ý cho thiết bị). `daily`: ẩn W, công suất 24h, lượt chạy. `viewer`: ẩn "Theo dõi".
- [ ] Test đỏ: xếp giảm dần theo tiền; "≈" và vạch đứt chỉ ở `low`; dòng phụ đúng 3 trường hợp; chi tiết id lạ → `EmptyState` + nút về danh sách; `daily` ẩn phần W; "Lập kế hoạch" ẩn khi không có gợi ý.
- [ ] Viết; xanh. Emulator `/devices`, `/devices/<id>`, `/devices/xyz`; so `shots/devices-*.png`; chi tiết ≤ 35 chữ.

Standards: `.claude/rules/ui.md`, `.claude/rules/data-layer.md`.

### Task 9: Cảnh báo (đợt C)

**Sở hữu:** `src/screens/alerts/**`, `src/features/alerts/{components,hooks}/**`, area `alerts`.
**Interfaces sinh ra:** `useMarkSeen()`, `useAlertFeedback()`, `useAddWatch()`, `useCancelWatch()` (sửa cache `alertsKeys.list()`; chấm chuông ở `HeaderActions` tự tắt).
Cảnh báo: `DetailHeader` + nút + (ẩn khi `viewer`) → `/alerts/new`; danh sách (icon theo `kind`, tiêu đề 1 dòng, thời gian tương đối từ `MOCK_NOW`, chấm chưa xem); bấm → `Actionsheet` chi tiết (tự đánh dấu đã xem, nút mở thiết bị, Đúng/Sai cho `anomaly`);
mục ĐANG THEO DÕI (`broken` có nhãn), huỷ có xác nhận; rỗng → `EmptyState` + nút "Nhờ Wappi theo dõi" → `/wappi`.
Thêm cảnh báo (formSheet): mẫu Ngày/Kỳ/Công suất/Theo thiết bị (`daily` bỏ hai mẫu sau), ngưỡng (`Input` số), thiết bị chọn sẵn từ `device`, Lưu → thêm watch, `router.back()`.
- [ ] Test đỏ: mở sheet đánh dấu đã xem; phản hồi chỉ ở `anomaly`; `viewer` không có +, đánh dấu, phản hồi; `daily` thiếu 2 mẫu; `device` chọn sẵn; ngưỡng rỗng hoặc ≤ 0 không lưu.
- [ ] Viết; xanh. Emulator `/alerts`, `/alerts/new`, `/alerts/new?device=<id>`; mỗi hàng ≤ 12 chữ.

Standards: `.claude/rules/ui.md`, `.claude/rules/data-layer.md`.

### Task 10: Wappi (đợt C)

**Sở hữu:** `src/features/copilot/**`, `src/screens/wappi/**`, area `wappi`.
**Interfaces:** copilot/schemas.ts: `Message = { id; role: 'user'|'assistant'; text: string; widgets: Widget[]; at: string; feedback: 'up'|'down'|null }`, `Widget` là union theo `kind` 14 loại của spec §6;
`Conversation = { id; title; pinned: boolean; updatedAt; messages: Message[] }`; `conversationsQuery`; `replyTo(text: string): Message` (replies.ts, khớp chuỗi gợi ý, trả widget có số lấy từ mock-data của chính feature, thống nhất với kịch bản số);
`useChat(conversationId)` → `{ messages; send(text): void; isReplying: boolean }` (chờ 800 ms); `WappiAvatar({ state: 'idle'|'playful'|'happy'; size: number })` (expo-image PNG task 1).
Màn theo `shots/wappi-screen-*.png`: tiêu đề "Wappi" + nút + (hội thoại mới) và nút lịch sử; `WappiAvatar playful` + câu mở; `ChatBubble`, `AnswerCard` (avatar `happy`, headline có số, thanh xếp hạng vạch đứt khi ước tính); `SuggestionChips` cuộn ngang; ô nhập `Input` + nút gửi (không mic).
Sheet: lịch sử (tìm, mở, đổi tên, ghim, xoá + hoàn tác 5 s), đồng ý (lần gửi đầu khi `wappiConsent` false; Không → không gửi), đánh giá xấu (lý do + chia sẻ), nguồn/dữ liệu gửi ra.
`empty`: hội thoại trống chỉ có avatar + gợi ý.
- [ ] Test đỏ: `replyTo` khớp 4 gợi ý và rơi về câu mặc định; gửi khi chưa đồng ý mở sheet, đồng ý thì gửi; xoá rồi hoàn tác trong 5 s giữ hội thoại; mỗi `kind` widget render không lỗi (test bảng); không có nút mic.
- [ ] Viết; xanh. Emulator `/wappi`: gõ bằng `adb -s emulator-5554 shell input text`, bấm gợi ý; so `shots/wappi-screen-*.png`.

Standards: `.claude/rules/ui.md`, `.claude/rules/data-layer.md`, `.claude/rules/state.md` (đọc `wappiConsent`).

### Task 11: Cài đặt + Không có nhà (đợt C)

**Sở hữu:** `src/screens/settings/**`, `src/screens/no-home/**`, `src/features/household/{components,hooks}/**` và phần mở rộng `household/{schemas,mock-data,queries}.ts` (thêm, không đổi `homeQuery`),
`src/features/{privacy,notifications}/**`, area `household`, `privacy`, `notify`, `account`, `settingsHub`, `noHome`.
Hub: `ProfileCard` (thật), hàng → Nhà, Tài khoản, Thông báo, Quyền riêng tư; Giao diện, Ngôn ngữ (`LanguageSwitch` có sẵn), Đăng xuất (`useSignOut` thật); `__DEV__` thêm hàng → `/settings/dev`; `isDemo` → hàng "Đang xem nhà demo · Đổi" mở sheet chọn nhà demo.
Nhà, Tài khoản, Thông báo, Quyền riêng tư, Nhật ký: theo bảng §4.2–4.3 spec; ghi giả sửa cache; Tài khoản: Sửa hồ sơ, Đổi mật khẩu, 2FA, Phiên đăng nhập không làm gì (đợt 2 auth sẽ nối), Xoá tài khoản mở sheet (kịch bản `viewer`: ẩn sửa và bảo mật);
Quyền riêng tư: switch Wappi đọc/ghi `wappiConsent` của store task 1.
Lỗi giữ đúng tên của spec auth-parity để nối sau chỉ thay dữ liệu: xoá tài khoản khi nhà còn thành viên → `new ApiError(409, 'home_has_members', { detail: 'home_has_members' })` (chủ nhà ở `normal`);
sau khi xác nhận xoá → trạng thái `account_deleting`; Sửa hồ sơ/Đổi mật khẩu/2FA ghi chú `kc_action` (chưa mở trang Keycloak trong mock). `NoHome`: nhập mã mời (6 ký tự; mock: mã `DEMO01` nhận, mã khác báo lỗi) + nút "Xem nhà demo" (sheet chọn, mock không đổi kịch bản).
- [ ] Test đỏ: hub giữ đăng xuất thật (mock `useSignOut` được gọi); `viewer` ẩn đúng mục; mã mời sai báo lỗi `selectable`; gỡ thành viên cần xác nhận; switch Wappi đổi store; nhật ký rỗng có `EmptyState`; xoá lịch sử cần xác nhận.
- [ ] Viết; xanh. Emulator mọi URL `settings/*`, kịch bản `noHome` trên 4 tab dữ liệu; mỗi hàng ≤ 12 chữ.

Standards: `.claude/rules/ui.md`, `.claude/rules/data-layer.md`, `.claude/rules/state.md`, `.claude/rules/auth.md` (chỉ đọc: không sửa luồng đăng xuất).

### Task 12: Soát cuối + docs (đợt D)

- [ ] `pnpm format:check && pnpm check`, `npx expo-doctor`: ghi kết quả thật vào `review.md`.
- [ ] Chụp mọi route sáng/tối vào `shots/`, đếm chữ, so 4 ảnh duyệt; ghi bảng màn → ảnh → số chữ vào `report.md`.
- [ ] Docs: `docs/architecture.md` (Current features: devices, billing, energy, alerts, plan, household, privacy, notifications, copilot), `docs/design-system.md` (component mới), `docs/components.md`,
  `.claude/skills/wattprint-base` (router), `scripts/docs-links.test.ts` xanh. Đề xuất (không tự sửa) dòng Expo trong docs/business/00-tong-quan/README.md.

Standards: `.claude/rules/ui.md`.

## Risks

| Rủi ro | Kiểm |
|---|---|
| Đổi layout `(app)` làm hỏng cổng đăng nhập | Task 1 không sửa `src/app/_layout.tsx`; emulator vẫn vào tab sau tải lại; test auth hiện có xanh. |
| Route trùng tên (`(tabs)/devices.tsx` và `devices/[id].tsx`, tương tự `stats`, `settings`) | Task 1 mở từng URL trên emulator; lỗi thì đổi chi tiết sang `device/[id]` và sửa bảng route trước đợt C. |
| Nhiều worker một cây file: `tsc`/`jest` toàn cục đỏ vì việc dở của người khác | Mỗi worker chạy test thư mục mình; `pnpm check` đầy đủ chỉ cuối đợt. |
| Dữ liệu chung đổi giữa đợt C | Sau đợt B, `schemas.ts`/`queries.ts` của task 2 đóng băng; cần đổi thì hỏi coordinator. |
| `formSheet` trên Android | Task 1 mở `/alerts/new`; không ổn thì bỏ `presentation`, màn thường + `DetailHeader`. |

## Review focus

| Đầu vào | Mong đợi | Test ở |
|---|---|---|
| Id không có trong mock (`/devices/xyz`, `/plan/xyz`) | `EmptyState` có đường quay lại, không crash | task 6, 8 |
| Đổi kịch bản sang `loading` rồi về `normal` khi đang ở màn chi tiết | Màn hiện `LoadingState` rồi dữ liệu, không kẹt | task 1 (emulator) |
| Ngôn ngữ en | Đủ khoá, tiền gọn kiểu en | task 1 `areas.test.ts`, task 2 `format.test.ts` |
| Cỡ chữ hệ thống lớn (200%) | Số và nhãn không bị cắt (không chiều cao cố định trên khung chữ) | task 12 (emulator `adb shell settings put system font_scale 2.0`) |
| URL cũ `/energy` | Màn 404 có nút về `/` | task 1 (emulator) |
