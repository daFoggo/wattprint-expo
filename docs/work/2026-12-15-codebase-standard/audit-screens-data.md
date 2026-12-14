# Audit Codebase Expo — Phạm vi Screens & Routes (`now`, `activity`, `devices`, `money`, `stats`, `plan`, `alerts`, `wappi`)

- **Repo đánh giá**: `D:/Dev_Projects/project-wattprint/wattprint-expo`
- **Ngày**: 2026-12-15
- **Phạm vi**: Toàn bộ 65 file trong `src/screens/{now,activity,devices,money,stats,plan,alerts,wappi}` và 20 route tương ứng trong `src/app/` (tổng **85 file**). Bỏ qua `src/components/ui` (vendored) và file sinh tự động.
- **Chuẩn đối chiếu**:
  - `wattprint-expo`: `AGENTS.md`, `docs/architecture.md`, `docs/components.md`, `docs/data-fetching.md`, `docs/performance.md`, `eslint.boundaries.js`, `.claude/rules/{ui,data-layer,state}.md`
  - `wattprint-nextjs`: `docs/project-structure.md`
  - Skills: `expo-project-structure`, `vercel-composition-patterns`, `vercel-react-native-skills`, `vercel-react-best-practices`

---

## 1. Tổng quan: Vì sao mở repo Expo thấy "rất bẩn" & phần nào từ chuẩn Next.js áp dụng được

### 1.1. Tóm tắt số lượng phát hiện

| Mức độ | Số lượng | Nhóm chính |
| --- | :---: | --- |
| **MUST** | 12 | `ARCH-01`, `ARCH-02`, `ROUTE-01`, `SIZE-01`, `SIZE-02`, `COMP-01`, `LOGIC-01`, `SAMPLE-01`, `DUP-01`, `PERF-01`, `PERF-02`, `PERF-03` |
| **SHOULD** | 12 | `ARCH-03`, `ARCH-04`, `ROUTE-02`, `SIZE-03`, `COMP-02`, `LOGIC-02`, `SAMPLE-02`, `DUP-02`, `PERF-04`, `PERF-05`, `PERF-06`, `TEST-01` |
| **MINOR** | 2 | `ROUTE-03`, `DOC-01` |

*(Tổng cộng **26 phát hiện**: 12 MUST, 12 SHOULD, 2 MINOR.)*

### 1.2. Nguyên nhân gốc khiến cấu trúc `src/screens/` bị rối

1. **Lỗ hổng biên giới ESLint ở tầng `src/screens/`**: `eslint.boundaries.js` chặn rất chặt `features/A -> features/B`, nhưng chỉ chặn `screens -> app` chứ **không chặn `screens/A -> screens/B`**. Vì vậy mọi thứ khó đặt vào `features/` (do chạm nhiều domain) đều bị dồn vào `src/screens/` rồi import chéo qua lại (`activity -> now`, `devices -> alerts`, `settings -> wappi`).
2. **File screen phình to & nhồi nhiều component**: 9 file vượt 400 dòng (đỉnh là `wappi/workspace.tsx` **819 dòng**, `devices/detail.tsx` **541 dòng**, `plan/new.tsx` **517 dòng**, `money/index.tsx` **498 dòng**). Nhiều file gộp cả screen, skeleton, sheet phụ, hàm format, hằng số domain và 3–7 component trong cùng một file.
3. **Logic nghiệp vụ & I/O tràn ra tầng UI**: `wappi/workspace.tsx` và `wappi/voice.tsx` gọi thẳng hàm trong `features/copilot/api.ts`, tự lặp SSE và quản lý audio; `plan/new.tsx`, `plan/plan-progress.tsx`, `plan/history.tsx`, `now/device-mix.tsx`, `stats/{rooms,standby,usage}.tsx`, `alerts/add-watch-sheet.tsx` tự tính tiền, chia bậc, gom nhóm, lọc dữ liệu và dựng payload snake_case ngay trong thân render.
4. **Lặp lại tiện ích & vi phạm quy tắc chính docs của Expo đề ra**: `formatSignedPercent` bị copy ở 3 nơi (2 bản bị lỗi `−0%`), `formatVnTime` lặp ở 3 nơi, `withUniwind(SymbolView)` lặp 4 nơi, `key` nằm trong `FlashList` row ở 2 nơi, `stats.test.tsx` đổ `sample.ts` vào query cache.
5. **Tài liệu của Expo lệch với code thực tế** (`DOC-01`): `docs/architecture.md` mô tả `features/<name>/screens/*-screen.tsx` (không tồn tại), `docs/performance.md` mô tả Wappi dùng `startRenderingFromBottom` (code thật dùng `initialScrollIndex` và comment bác bỏ `startRenderingFromBottom`).

### 1.3. Đối chiếu `wattprint-nextjs/docs/project-structure.md` — Áp dụng gì cho Expo?

| Nguyên tắc của `wattprint-nextjs` | Áp dụng cho `wattprint-expo`? | Ghi chú thực tế |
| --- | :---: | --- |
| **1. Vertical Slices + ESLint chặn ranh giới dứt điểm** (§1.1, §1.5, §4) | **Áp dụng** | Cần bổ sung rule cấm `screens/A` import `screens/B` trong `eslint.boundaries.js` (trừ layout shell chung). |
| **2. `app/` chỉ làm routing & đọc params; screen/feature route-agnostic** (§1.2, §1.3) | **Áp dụng** | Hiện `alerts/index.tsx` và `wappi/voice.tsx` đang tự gọi `useLocalSearchParams`; `src/app/` viết 3 kiểu export khác nhau. |
| **3. Phân cấp rõ phạm vi component (`_components` cục bộ / feature / shared)** (§3.1) | **Áp dụng** | Thay vì đổ phẳng mọi thứ vào `src/screens/<name>/`, tách rõ screen entry, sub-component nội bộ, skeleton, và đẩy UI dùng ở feature thứ 2 (`NumberStepper`, `StyledSymbol`, `useVietnamDay`) lên shared. |
| **4. Composition thay boolean props, tách state khỏi UI** (§3.2) | **Áp dụng** | Nhiều component đang có 3–5 boolean prop (`AnswerCard`, `ConversationSheet`, `Composer`, `UsageWeekCard`, `DetailSkeleton`, `RoomsBreakdown`). |
| **5. Không barrel files (`index.ts` re-export)** (§4.5) | **Áp dụng** | Expo đã tuân thủ tốt (chỉ dùng `index.tsx` làm component root, chưa thấy barrel re-export trong phạm vi audit). |
| **6. RSC / `server-only` / Server Actions / `lib/dal`** (§1.4, §3) | **Không áp dụng** | Expo là client RN thuần dùng TanStack Query + `createApiClient`. Tương đương trên Expo là: **Screen không gọi `features/*/api.ts` trực tiếp** mà đi qua `queries.ts` và `hooks/use-*.ts`. |
| **7. Bỏ thư mục `src/` & cấu trúc monorepo `packages/`** (§2, §6) | **Không áp dụng** | Expo cần `src/` để tách khỏi `android/`, `ios/`, `app.config.ts` (khớp `expo-project-structure`) và là repo single-app. |
| **8. URL-first cho mọi filter/tab tạm** (§5) | **Áp dụng một phần** | Áp dụng cho deep-link / route param (`[id]`, `?watch=`, `?add=`); tab/filter nội bộ trong screen hoặc sheet trên mobile giữ ở `useState` là hợp lý. |

---

## 2. Danh sách phát hiện chi tiết

### Nhóm A — Kiến trúc, Biên giới & Route (`ARCH-*`, `ROUTE-*`)

#### `ARCH-01` · **MUST** — Import chéo giữa các thư mục trong `src/screens/` (ESLint chưa chặn)

- **Vị trí**:
  - `src/screens/activity/index.tsx:22` (`import { ActivityRunRow, deviceTypes } from '@/screens/now/activity-list'`)
  - `src/screens/devices/detail.tsx:39-40` (`import { AddWatchSheet } from '@/screens/alerts/add-watch-sheet'`, `import { DeviceAlertOptions } from '@/screens/alerts/device-alert-options'`)
  - `src/screens/wappi/consent-sheet.tsx:14` *(đang bị `src/screens/settings/privacy.tsx:41` import chéo từ ngoài phạm vi — cho thấy vị trí đặt sai)*
- **Quy tắc bị vi phạm**: `wattprint-nextjs/docs/project-structure.md` §1.1, §3.1, §4; `docs/architecture.md` §Rules; `eslint.boundaries.js:79-83`.
- **Vấn đề**: Các màn hình phụ thuộc trực tiếp vào nội bộ của màn hình khác. `eslint.boundaries.js` chỉ cấm `src/screens` import `@/app` mà bỏ ngỏ việc `src/screens/A` import `src/screens/B`, tạo ra mạng lưới phụ thuộc chéo y như lỗi cross-feature mà repo cố tránh.
- **Cách sửa cụ thể**:
  1. Tách `ActivityRunRow` sang `src/features/energy/components/activity-run-row.tsx` (nhận prop `deviceType: string` thay vì tự import `features/devices`), chuyển `deviceTypes` sang `src/features/devices/pricing.ts` (hoặc `src/features/devices/device-map.ts`).
  2. Vì `AddWatchSheet` đọc 7 query xuyên 5 feature (`alerts`, `billing`, `devices`, `energy`, `stats`) nên **không thể** chuyển nguyên khối vào `src/features/alerts/` (sẽ vi phạm `eslint.boundaries.js`). Chuyển luồng thêm cảnh báo thành một modal route riêng: `src/app/(app)/alerts/new.tsx` -> `src/screens/alerts/new-watch-screen.tsx` (nhận `initialDeviceId?: string`), để cả `alerts` lẫn `devices/detail` mở bằng `router.push({ pathname: '/alerts/new', params: { deviceId } })`. Phần UI thuần (template list, chooser, preview) tách sang `src/features/alerts/components/`.
  3. Tách `DeviceAlertOptions` thành component thuần của feature `alerts` tại `src/features/alerts/components/device-alert-options.tsx` chỉ nhận `homeId: string`, `deviceId: string`, `deviceName: string`, `daily: boolean`, `watches: Watch[] | undefined` (bỏ import type `Device` từ `features/devices` và `Home` từ `features/household` để tuân thủ `eslint.boundaries.js`).
  4. Chuyển `ConsentSheet` sang `src/features/privacy/components/wappi-consent-sheet.tsx` (tự dùng `Actionsheet` + `SheetHeader` thay vì phụ thuộc `WappiSheet` trong `screens/wappi/conversation-sheet.tsx`).
  5. Bổ sung rule theo từng thư mục con của `src/screens/<domain>/**` trong `eslint.boundaries.js` (cấm import `@/screens/(?!<domain>|app-header)` — hoặc tách `AppHeader` sang `src/components/layout/` nếu bỏ phụ thuộc feature, **cần kiểm** `src/screens/app-header/index.tsx` có import feature không trước khi chọn vị trí cuối).

---

#### `ARCH-02` · **MUST** — Screen gọi trực tiếp `features/copilot/api.ts` và điều phối SSE / Audio

- **Vị trí**:
  - `src/screens/wappi/workspace.tsx:36-37,279-350`
  - `src/screens/wappi/voice.tsx:13-14,114-232`
- **Quy tắc bị vi phạm**: `docs/architecture.md` §Layout (`features/<name>/hooks/` đóng gói composed hooks); `docs/data-fetching.md:9-11`; `wattprint-nextjs/docs/project-structure.md` §1.2, §3.
- **Vấn đề**: Cả `WappiWorkspace` lẫn `VoiceConversation` đều import trực tiếp `readAnswer`, `speakPart`, `transcribe`, `streamChat` từ `@/features/copilot/api` cùng `recordAudio`, `playMp3`, `createSpeechQueue`. `voice.tsx` còn tự chạy vòng lặp `for await (const event of events)` SSE, ngưỡng dBFS `-42`, che PII `redactPersonalData`, và tự invalidate query cache ngay trong component UI.
- **Cách sửa cụ thể**:
  1. Tạo `src/features/copilot/hooks/use-dictation.ts` đóng gói `recordAudio` -> `transcribe`, bộ đếm `seconds`, trạng thái `recording` và `AbortSignal`.
  2. Tạo `src/features/copilot/hooks/use-read-aloud.ts` đóng gói `createSpeechQueue` + `speakPart` + `playMp3` + fallback `readAnswer` + hủy qua `AbortController`, dùng chung cho cả `workspace.tsx` và `voice.tsx`.
  3. Tạo `src/features/copilot/hooks/use-voice-session.ts` đóng gói vòng lặp `listen()` + `speakTurn()` + đọc SSE `streamChat` + invalidate `copilotKeys`. `src/screens/wappi/voice.tsx` chỉ còn nối hook này vào `<VoiceMode />` và `<ConsentSheet />`.

---

#### `ARCH-03` · **SHOULD** — Vi phạm quy tắc "second feature" & nhét logic thuần trong file UI component

- **Vị trí**:
  - `src/screens/plan/new.tsx:33` (`import { NumberStepper } from '@/features/alerts/components/number-stepper'`)
  - `src/screens/plan/index.tsx:19`, `src/screens/plan/new.tsx:34` (`import { adviceLabel } from '@/features/devices/components/device-tip-card'`)
  - `src/screens/now/activity-list.tsx:11`, `src/screens/alerts/index.tsx:24-26` (`import { excessMoney, rowTitle, signalLabel } from '@/features/alerts/components/alert-sheet'`)
  - `src/screens/activity/index.tsx:15`, `src/screens/now/index.tsx:18`, `src/screens/plan/plan-progress.tsx:16` (`import { useVietnamDay } from '@/features/billing/hooks/use-billing-day'`)
- **Quy tắc bị vi phạm**: `docs/architecture.md` §Rules ("Extract to shared (`components/`, `lib/`) only when a second feature needs it"); `docs/components.md` §8.
- **Vấn đề**:
  - `NumberStepper` là control tăng/giảm số thuần UI, đã được dùng ở domain thứ 2 (`plan` ngoài `alerts`) nhưng vẫn nằm trong `features/alerts/components/`.
  - `useVietnamDay` là hook theo dõi ngày theo múi giờ Việt Nam (không phụ thuộc billing), đang được 4 màn hình (`now`, `activity`, `money`, `plan`) import từ `features/billing`.
  - `adviceLabel` và `rowTitle`/`signalLabel`/`excessMoney` là các hàm format/presentation thuần nhưng bị export từ file UI component (`.tsx`), kéo theo toàn bộ dependency UI của sheet/card khi chỉ cần hàm xử lý text.
- **Cách sửa cụ thể**:
  1. Di chuyển `src/features/alerts/components/number-stepper.tsx` -> `src/components/number-stepper.tsx`.
  2. Tách `useVietnamDay` sang `src/hooks/use-vietnam-day.ts` (giữ `useBillingCycleRefresh` tại `src/features/billing/hooks/use-billing-day.ts`).
  3. Chuyển `rowTitle`, `signalLabel`, `excessMoney` từ `src/features/alerts/components/alert-sheet.tsx` sang `src/features/alerts/presentation.ts`.
  4. Tách `adviceLabel` sang file thuần `src/features/devices/advice-label.ts` (hoặc `src/features/billing/forecast.ts` nếu type `DeviceAdvice` thuộc `billing` — **cần kiểm** file định nghĩa `DeviceAdvice` trong `src/features/billing/schemas.ts` vs `src/features/devices/components/device-tip-card.tsx` để chọn đúng feature chủ quản).

---

#### `ARCH-04` · **SHOULD** — Wrap `SymbolView` với `withUniwind` lặp lại ở nhiều file

- **Vị trí**: `src/screens/now/weather-pill.tsx:22` (`const StyledSymbol = withUniwind(SymbolView)`) — cùng lặp lại tại `src/components/device-icon.tsx:5`, `src/components/floating-tab-bar.tsx:12`, `src/features/copilot/components/voice-icon.tsx:4`.
- **Quy tắc bị vi phạm**: `AGENTS.md:62-63`, `docs/components.md:223`, `.claude/rules/ui.md:19` ("wrap third-party components with `withUniwind` once").
- **Vấn đề**: Cùng một third-party component `SymbolView` từ `expo-symbols` bị gọi `withUniwind(SymbolView)` tới 4 lần ở 4 file khác nhau.
- **Cách sửa cụ thể**: Tạo một file dùng chung duy nhất `src/components/styled-symbol.tsx` (`export const StyledSymbol = withUniwind(SymbolView);`) và import lại ở `src/screens/now/weather-pill.tsx` cùng 3 nơi còn lại.

---

#### `ROUTE-01` · **MUST** — Screen tự đọc `useLocalSearchParams` thay vì nhận props từ route `src/app/`

- **Vị trí**:
  - `src/app/(app)/alerts.tsx:1` và `src/screens/alerts/index.tsx:2,144,410`
  - `src/app/(app)/wappi/voice.tsx:1-3` và `src/screens/wappi/voice.tsx:2,47`
- **Quy tắc bị vi phạm**: `docs/architecture.md:14,41`; `expo-project-structure` ("route-specific concerns only — e.g. read url params here"); `wattprint-nextjs/docs/project-structure.md` §1.2–1.3.
- **Vấn đề**:
  - `src/screens/alerts/index.tsx` gọi `useLocalSearchParams<{ watch?: string }>()` tới **2 lần** (ở cả `AlertsScreen` dòng 410 lẫn `AlertsInbox` dòng 144), trong khi route `src/app/(app)/alerts.tsx` chỉ re-export trống.
  - `src/screens/wappi/voice.tsx` tự gọi `useLocalSearchParams<{ home?: string; conversation?: string }>()` ở dòng 47 thay vì nhận props từ `src/app/(app)/wappi/voice.tsx`.
  - Việc này đi ngược chính mẫu tốt đang có ở `src/app/(app)/devices/[id]/index.tsx`, `runs.tsx`, `plan/[id].tsx`, `plan/new.tsx`.
- **Cách sửa cụ thể**:
  1. Trong `src/app/(app)/alerts.tsx`: đọc `watch` từ `useLocalSearchParams<{ watch?: string | string[] }>()` (chuẩn hóa `Array.isArray`), truyền `<AlertsScreen initialWatchId={watchId} />`. Xóa `useLocalSearchParams` khỏi `src/screens/alerts/index.tsx`.
  2. Trong `src/app/(app)/wappi/voice.tsx`: đọc `home` và `conversation` từ `useLocalSearchParams`, truyền `<WappiVoice initialHomeId={homeId} initialConversationId={conversationId} />`. Xóa `useLocalSearchParams` khỏi `src/screens/wappi/voice.tsx`.

---

#### `ROUTE-02` · **SHOULD** — Hai route screen độc lập nằm chung một file (`PlanHistory` & `PlanDetail`)

- **Vị trí**: `src/screens/plan/history.tsx:64,172`, `src/app/(app)/plan/history.tsx:1`, `src/app/(app)/plan/[id].tsx:3`.
- **Quy tắc bị vi phạm**: `docs/architecture.md:23,43`; `expo-project-structure`.
- **Vấn đề**: Route `/plan/[id]` (`src/app/(app)/plan/[id].tsx`) phải import `PlanDetail` từ `@/screens/plan/history`. Nhìn cấu trúc thư mục `src/screens/plan/` không thể thấy file của màn hình chi tiết kế hoạch.
- **Cách sửa cụ thể**: Tách `PlanDetail` (dòng 172–214) sang `src/screens/plan/detail.tsx` và đổi import ở `src/app/(app)/plan/[id].tsx` sang `@/screens/plan/detail`.

---

#### `ROUTE-03` · **MINOR** — Thiếu nhất quán kiểu export trong `src/app/` & ép kiểu `as Href`

- **Vị trí**:
  - `export { default } from ...`: `src/app/(app)/alerts.tsx:1`, `src/app/(app)/money/bills.tsx:1`, `src/app/(app)/money/forecast.tsx:1` (tương ứng `src/screens/alerts/index.tsx:407`, `src/screens/money/bills.tsx:22`, `src/screens/money/forecast.tsx:100` dùng default export).
  - `import { X }; export default X;`: `src/app/(app)/plan.tsx:1-3`, `src/app/(app)/plan/history.tsx:1-3`, `src/app/(app)/wappi/voice.tsx:1-3`.
  - Wrapper `export default function XRoute() { return <X />; }`: các route tabs, `activity.tsx`, `stats/*.tsx`.
  - Ép kiểu `as Href`: `src/screens/stats/index.tsx:402,408,422,443`, `src/screens/stats/rooms.tsx:261`.
- **Quy tắc bị vi phạm**: `expo-project-structure` (named export cho screen, wrapper component cho route), type-safety của Expo Router.
- **Vấn đề**: Cùng một repo nhưng có 3 phong cách nối route <-> screen và lẫn lộn default/named export; `stats/rooms.tsx:261` tự nối chuỗi URL `/devices/${encodeURIComponent(deviceId)} as Href` thay vì dùng `{ pathname: '/devices/[id]', params: { id: deviceId } }` như `devices/index.tsx:144` và `now/activity-list.tsx:39`.
- **Cách sửa cụ thể**:
  1. Thống nhất: mọi screen trong `src/screens/` dùng named export (`export function AlertsScreen()`, `export function MoneyBillsScreen()`, `export function MoneyForecastScreen()`), mọi route trong `src/app/` bọc bằng `export default function <Name>Route() { return <<Name>Screen />; }`.
  2. Thay toàn bộ `as Href` ở `src/screens/stats/index.tsx` bằng đường dẫn literal `'/stats/usage'`, `'/stats/rooms'`, `'/stats/standby'`, `'/stats/peers'` và ở `src/screens/stats/rooms.tsx:261` bằng `{ pathname: '/devices/[id]', params: { id: deviceId } }` (**cần kiểm** cấu hình typed routes trong `tsconfig.json` / `.expo/types/router.d.ts` để xác nhận không cần `as Href`).

---

### Nhóm B — File quá lớn & Nhiều component trong một file (`SIZE-*`)

#### `SIZE-01` · **MUST** — `src/screens/wappi/workspace.tsx` là God file 819 dòng

- **Vị trí**: `src/screens/wappi/workspace.tsx:1-819` (`WappiWorkspace`: 636 dòng; `Greeting`: dòng 714–724; `AnswerDetails`: dòng 726–819).
- **Quy tắc bị vi phạm**: `expo-project-structure`, `docs/components.md`, `wattprint-nextjs/docs/project-structure.md` §3.1 (tách trách nhiệm).
- **Vấn đề**: Một file gánh tới 10 trách nhiệm khác nhau: consent state machine, thread/draft sync, chat streaming, dictation audio, text-to-speech playback, keyboard/scroll anchoring, rating, header, suggestion strip, và 5 modal/sheet, cộng thêm 2 component khác ở cuối file.
- **Cách sửa cụ thể**:
  - Tách `Greeting` -> `src/screens/wappi/greeting.tsx`
  - Tách `AnswerDetails` -> `src/screens/wappi/answer-details-sheet.tsx`
  - Tách header + banners (dòng 504–561) -> `src/screens/wappi/wappi-header.tsx`
  - Tách dải gợi ý (dòng 574–598) -> `src/screens/wappi/suggestion-strip.tsx`
  - Tách scroll anchor + keyboard lift (dòng 158–224) -> `src/screens/wappi/use-chat-scroll.ts`
  - Tách dictation + TTS sang feature hooks theo `ARCH-02`
  - Giữ `src/screens/wappi/workspace.tsx` làm tầng lắp ghép (~180–220 dòng).

---

#### `SIZE-02` · **MUST** — 8 file screen/sheet vượt 400 dòng, nhồi 3–6 component & skeleton trong cùng 1 file

- **Vị trí**:
  - `src/screens/devices/detail.tsx` (**541 dòng**, 3 component: `DetailSkeleton`, `DeviceForecastSkeleton`, `DeviceDetailScreen`)
  - `src/screens/plan/new.tsx` (**517 dòng**, 4 component: `NewPlanSkeleton`, `NewPlanFooterSkeleton`, `NewPlan`, `PlanBuilder` + inline `Actionsheet` chọn ngày)
  - `src/screens/money/index.tsx` (**498 dòng**, 4 component: `BillSkeleton`, `PastRowSkeleton`, `MoneyContent`, `Money`)
  - `src/screens/stats/index.tsx` (**460 dòng**, 6 component: `PowerChartCard`, `PowerChartSkeleton`, `DailyPowerCard`, `DailyPowerSkeleton`, `StatsContent`, `StatsScreen`)
  - `src/screens/stats/usage.tsx` (**452 dòng**, 5 component: `UsageDayCard`, `UsageWeekCard`, `UsageCycleCard`, `UsageSkeleton`, `StatsUsageScreen`)
  - `src/screens/alerts/index.tsx` (**429 dòng**, 5 component: `AlertsTabs`, `AlertRowSkeleton`, `AlertsPendingBody`, `AlertsInbox`, `AlertsScreen`)
  - `src/screens/alerts/add-watch-sheet.tsx` (**426 dòng**, 3 component: `DevicePreviewSkeleton`, `TemplatesSkeleton`, `AddWatchSheet` với chuỗi ternary 9 tầng dòng 255–421)
  - `src/screens/stats/rooms.tsx` (**416 dòng**, 4 component: `RoomsBreakdown`, `ForecastPending`, `RoomsSkeleton`, `StatsRoomsScreen` + inline `Actionsheet` chi tiết phòng)
- **Quy tắc bị vi phạm**: `expo-project-structure`, `docs/components.md`, nguyên tắc tách nhỏ màn hình và sub-component nội bộ.
- **Vấn đề**: Rất khó đọc, khó review diff và khó tách test đơn vị vì skeleton, card, modal sheet và screen orchestration dồn hết vào cùng một file dài 400–540 dòng.
- **Cách sửa cụ thể**:
  - `src/screens/devices/`: tách `detail-skeleton.tsx`, `device-stats-cards.tsx`, `device-daily-chart-card.tsx` khỏi `detail.tsx`.
  - `src/screens/plan/`: tách `new-plan-skeleton.tsx`, `plan-builder.tsx`, `start-date-sheet.tsx`, `standby-cut-picker.tsx` khỏi `new.tsx`.
  - `src/screens/money/`: tách `bill-skeleton.tsx`, `tier-breakdown-list.tsx`, `past-bill-row.tsx` khỏi `index.tsx`.
  - `src/screens/stats/`: tách `power-chart-card.tsx` + `daily-power-card.tsx` khỏi `index.tsx`; tách `usage-day-card.tsx`, `usage-week-card.tsx`, `usage-cycle-card.tsx`, `usage-skeleton.tsx` khỏi `usage.tsx`; tách `rooms-breakdown.tsx`, `room-devices-sheet.tsx`, `rooms-skeleton.tsx` khỏi `rooms.tsx`.
  - `src/screens/alerts/`: tách `alerts-skeleton.tsx`, `alert-inbox-list.tsx`, `watch-list.tsx` khỏi `index.tsx`; tách `add-watch-sheet.tsx` thành `watch-sheet-skeletons.tsx`, `watch-template-list.tsx`, `watch-chooser-view.tsx`, `watch-configure-view.tsx`.

---

#### `SIZE-03` · **SHOULD** — File 140–360 dòng gom nhiều component không đồng vai trò hoặc ẩn component dùng chung

- **Vị trí**:
  - `src/screens/money/forecast-summary.tsx` (278 dòng, **7 exported components**: `ForecastOverview`, `ForecastOverviewSkeleton`, `ForecastHeadlineSkeleton`, `ForecastHeadlineCard`, `ForecastCumulativeContent`, `ForecastCumulativeSkeleton`, `ForecastCumulativeCard`)
  - `src/screens/wappi/conversation-sheet.tsx` (287 dòng, 4 component: `SheetFrame`, `WappiSheet`, `HistorySkeleton`, `ConversationSheet` — `WappiSheet` đang bị `consent-sheet.tsx:9`, `feedback-sheet.tsx:10`, `workspace.tsx:60` import ké từ `conversation-sheet.tsx`)
  - `src/screens/wappi/chat-thread.tsx` (333 dòng, 3 component: `ChatBubble`, `ThreadSkeleton`, `AnswerCard` 270 dòng)
  - `src/screens/plan/plan-progress.tsx` (331 dòng, 3 component: `PlanVerdict`, `PlanProgressSkeleton`, `PlanProgress`)
  - `src/screens/money/forecast.tsx` (352 dòng, 3 component + `renderBody` dài 170 dòng)
  - `src/screens/devices/runs.tsx` (262 dòng, 2 component + render lặp)
  - `src/screens/stats/standby.tsx` (226 dòng, 4 component: `StandbyCard`, `StandbySkeleton`, `StandbyTip`, `StatsStandbyScreen`)
  - `src/screens/stats/peers.tsx` (214 dòng, 3 component: `PeersBreakdown`, `PeersSkeleton`, `StatsPeersScreen`)
  - `src/screens/money/past-bills-view.tsx` (217 dòng, 2 component)
  - `src/screens/now/activity-list.tsx` (140 dòng, 3 component + helper `deviceTypes`)
  - `src/screens/now/weather-pill.tsx` (139 dòng, gộp trigger pill + `Actionsheet` 24h)
  - `src/screens/plan/plan-page.tsx` (61 dòng, trộn hook `usePlanHome` trả JSX + layout component `PlanPage`)
- **Quy tắc bị vi phạm**: `expo-project-structure`, `docs/components.md`.
- **Vấn đề**: Tên file không phản ánh hết export bên trong (điển hình `WappiSheet` ẩn trong `conversation-sheet.tsx`, 7 component trong `forecast-summary.tsx`); riêng `usePlanHome` trả trực tiếp JSX (`<ErrorState />` / `<OfflineState />`) từ một custom hook làm trộn lớp dữ liệu với UI.
- **Cách sửa cụ thể**:
  - Tách `SheetFrame` + `WappiSheet` ra `src/screens/wappi/wappi-sheet.tsx`.
  - Tách `forecast-summary.tsx` thành `forecast-overview.tsx`, `forecast-headline-card.tsx`, `forecast-cumulative-card.tsx`.
  - Tách `chat-thread.tsx` thành `chat-bubble.tsx`, `thread-skeleton.tsx`, `answer-card.tsx`, `answer-actions.tsx`.
  - Tách `PlanVerdict` sang `src/features/plan/components/plan-verdict.tsx`, tách `PlanProgressSkeleton` sang `src/screens/plan/plan-progress-skeleton.tsx`.
  - Tách `WeatherForecastSheet` sang `src/screens/now/weather-forecast-sheet.tsx`.
  - Tách `usePlanHome` sang `src/screens/plan/use-plan-home.ts` chỉ trả dữ liệu/trạng thái (`home`, `homeId`, `error`, `isPaused`), để component gọi tự render `ErrorState`/`OfflineState`.

---

### Nhóm C — Composition Patterns & Boolean Props (`COMP-*`)

#### `COMP-01` · **MUST** — Lạm dụng boolean props điều khiển chế độ/bố cục (Boolean Prop Proliferation)

- **Vị trí**:
  - `src/screens/wappi/chat-thread.tsx:64-93` — `AnswerCard` nhận **5 boolean props** (`last`, `newTurn`, `daily`, `ratingPending`, `reading`) trong tổng số 13 props.
  - `src/screens/wappi/conversation-sheet.tsx:72-90` — `ConversationSheet` nhận **4 boolean props** (`loading`, `paused`, `busy`, `failed`) trong tổng số 12 props.
  - `src/screens/wappi/composer.tsx:16-36` — `Composer` nhận **3 boolean props** (`online`, `replying`, `cannotSend`).
  - `src/screens/stats/usage.tsx:94-102` — `UsageWeekCard` dùng `weekly: boolean` để đổi ngữ nghĩa hoàn toàn giữa "trung bình ngày / 7 ngày" và "trung bình tuần / 4 tuần" (đổi tiêu đề, đổi trục X).
  - `src/screens/devices/detail.tsx:48-56` — `DetailSkeleton` dùng `daily: boolean`, `watch: boolean`.
  - `src/screens/stats/rooms.tsx:69-76` — `RoomsBreakdown` dùng `byRoom: boolean`, `forecastPending?: boolean`.
  - `src/screens/now/activity-list.tsx:62-76` — `ActivityList` dùng `daily: boolean`, `loading: boolean`.
  - `src/screens/alerts/watch-details-sheet.tsx:23-37` — `WatchDetailsSheet` dùng `daily: boolean`, `canWrite: boolean`.
  - `src/screens/wappi/feedback-sheet.tsx:12-22` — `FeedbackSheet` dùng `pending: boolean`, `failed: boolean`.
  - `src/screens/devices/device-list.tsx:39` — `DeviceList` dùng `daily: boolean`.
  - `src/screens/now/index.tsx:183` — `<HeadlineEm large />` dùng boolean prop đổi size (khai báo ở `src/components/headline.tsx:16`).
- **Quy tắc bị vi phạm**: `vercel-composition-patterns` (`architecture-avoid-boolean-props`, `patterns-explicit-variants`, `architecture-compound-components`), `docs/components.md` §3, `wattprint-nextjs/docs/project-structure.md` §3.2.
- **Vấn đề**: Nhiều boolean mode/layout prop kết hợp tạo ra số trạng thái tổ hợp bùng nổ (`2^N`), dẫn tới nhiều điều kiện lồng nhau phức tạp (`!daily && ...`, `loading ? ... : !rows && error ? ... : !rows && paused ? ...`).
- **Cách sửa cụ thể**:
  1. `UsageWeekCard`: tách thành 2 explicit variant `UsageSevenDayCard` và `UsageFourWeekCard` (dùng chung `UsageComparisonCard` nhận `title`, `average`, `delta`, `series`, `comparison`, `xLabels`).
  2. `Composer`: chuyển thành compound component (`Composer.Frame`, `Composer.PrivacyWarning`, `Composer.Input`, `Composer.StopButton`, `Composer.SendActions`) hoặc nhận 1 enum `mode: 'offline' | 'idle' | 'replying' | 'blocked'` thay cho 3 boolean.
  3. `ConversationSheet`: gộp `loading`/`paused`/`error`/`conversations` thành 1 discriminated union `status` (`{ kind: 'loading' } | { kind: 'offline' } | { kind: 'error'; error: Error } | { kind: 'ready'; items: Conversation[] }`).
  4. `AnswerCard`: tách các vùng hành động (`AnswerActions`, `AnswerSources`, `AnswerFollowUps`) và dùng `children`/slots hoặc prop object theo vai trò thay vì 5 boolean rời rạc.
  5. `WatchDetailsSheet`: thay `canWrite: boolean` bằng `children` (action slot chứa nút Stop, chỉ caller có quyền mới truyền vào — giống chuẩn `EmptyState`), đổi `daily: boolean` sang `granularity: 'daily' | 'hourly'`.
  6. `HeadlineEm`: đổi `large?: boolean` thành `size?: 'default' | 'lg'` qua `tva` trong `src/components/headline.tsx`, cập nhật `src/screens/now/index.tsx:183` sang `<HeadlineEm size="lg" />`.

---

#### `COMP-02` · **SHOULD** — Override style nội bộ tại call site, tự viết lại component đã có, và API sheet không nhất quán

- **Vị trí**:
  - `src/screens/wappi/composer.tsx:69,80` (`<Input ... className="h-auto min-h-14 items-end rounded-3xl p-1 pl-2">`, `<InputField ... className="my-0 h-auto max-h-32 flex-1 py-3">`)
  - `src/screens/wappi/feedback-sheet.tsx:28-31` (tự dựng hàng `Switch` thay vì dùng `@/components/switch-row`)
  - `src/screens/stats/usage.tsx:232,318,365`, `src/screens/alerts/add-watch-sheet.tsx:72,405` (tự viết `<Text>` tiêu đề mục thay vì dùng `@/components/section-label`)
  - `src/screens/alerts/add-watch-sheet.tsx:250` (dùng RN `ScrollView` trong `ActionsheetContent` thay vì `ActionsheetScrollView` như 5 sheet khác)
  - `src/screens/money/how-forecast-sheet.tsx:23` (`isOpen: boolean` + parent conditional mount) vs `src/screens/money/device-forecast-sheet.tsx:27,57` (`device: T | null` + `isOpen` cứng) vs `src/screens/stats/rooms.tsx:358` (`Actionsheet` luôn mount với `isOpen={selectedRoom !== undefined}`)
  - `src/screens/plan/plan-progress.tsx:91-105` & `src/screens/plan/history.tsx:204-205` (truyền trùng cả `plan={record.data}` và `record={record.data}`)
- **Quy tắc bị vi phạm**: `docs/components.md` §3 ("Size and variants through `tva`, never `className` overrides at call sites"), §8; tính nhất quán UI.
- **Vấn đề**: Phá vỡ tính đồng nhất của design system (override padding/height/radius của `Input` tại call site, tự nhân bản `SwitchRow` và `SectionLabel`, mỗi sheet một kiểu đóng/mở).
- **Cách sửa cụ thể**:
  1. Thêm `variant="composer"` cho `Input`/`InputField` trong `src/skin/input.ts` (và cập nhật `docs/design-system.md`), bỏ override `h-auto`/`p-1`/`py-3`/`rounded-3xl` ở `composer.tsx`.
  2. Thay bằng `<SwitchRow />` ở `feedback-sheet.tsx`, `<SectionLabel />` ở `stats/usage.tsx` và `add-watch-sheet.tsx`, `<ActionsheetScrollView />` ở `add-watch-sheet.tsx`.
  3. Chuẩn hóa `PlanProgress` nhận union `{ mode: 'active'; plan: Plan } | { mode: 'completed'; record: PlanRecord } | { mode: 'preview'; plan: Plan; today: string }`.

---

### Nhóm D — Logic nghiệp vụ nằm trong Screen (`LOGIC-*`)

#### `LOGIC-01` · **MUST** — Tính toán tiền, năng lượng, chu kỳ, gom nhóm, và dựng payload API nằm ngay trong thân Screen

- **Vị trí**:
  - `src/screens/plan/new.tsx:204-256,297-358` — kiểm tra lệch chu kỳ, dựng `Opportunity[]` + payload snake_case (`device_id`, `start_on`), ghép `ALWAYS_ON`, tính `duration`, `standbyKwh`, `delta`, `tier`, `avoidsTier`, `signal`, `billFor`, `saving`, `failCode`.
  - `src/screens/plan/plan-progress.tsx:110-165,256-276` — tính `afterEnd`, `stoppedOn`, `until`, lọc `deviceIds`, tính `duration`, `day`, `outcome`, `completed`, `targetPerDay`, `allowed`, `deviceSeries`, và gọi `deviceVs(...)` trong `.map()`.
  - `src/screens/plan/history.tsx:70-98` — map `outcomeOf`, gom nhóm `byYear` bằng `Map`, cộng tổng `total` và quy đổi `worth` tiền bằng `planProgress` + `planTariff`.
  - `src/screens/now/device-mix.tsx:67-80` — tự tính `total`, lọc `MIN_SHARE`, tách `big`/`rest`, sort lại dù `src/screens/now/device-mix-data.ts` nằm ngay cạnh! Dòng 68 thậm chí phải lọc bỏ `slice.id !== 'rest'` mà `device-mix-data.ts` vừa tạo ở bước trước.
  - `src/screens/now/index.tsx:112-120,144-149` — logic chọn `usage` daily vs realtime, lọc freshness bằng `vnDayKey(bill.dataUpdatedAt) === day`, tính `hasUsableData`, `canShowMeasurements`, `cost`.
  - `src/screens/stats/rooms.tsx:42-67` — `buildBarBreakdown` gom top 3 + `other-devices`.
  - `src/screens/stats/standby.tsx:29-30,41-52` — hằng số `HOURS_IN_30_DAYS`/`HOURS_PER_YEAR`, tính `thirtyDayKwh`, `yearKwh`, và nhân giá tiền trong `StandbyCard`.
  - `src/screens/stats/usage.tsx:53-57,104-107,297,311,370,400-402` — tính `avg`, `delta`, `pairDelta`, `cycleStart` (`${vnDayKey(now).slice(0, 8)}01`).
  - `src/screens/alerts/index.tsx:48-62,193-206` — bảng domain `watchPeriods`, `homeAlertIcons`, hàm `watchSubtitle`.
  - `src/screens/alerts/add-watch-sheet.tsx:150-179,209-225` — tổng hợp `alertSources`, sort `bills`, dựng `templates`, tính `canSave`, `history`, `hits`.
  - `src/screens/devices/detail.tsx:266-290` — tính `daily`, `activeWatches`, `periodMoney`, và cắt chuỗi `.key.replace('forecast-', '')` (phụ thuộc ngầm vào format key nội bộ của `buildDeviceDailyBars`).
  - `src/screens/wappi/conversation-sheet.tsx:94-95,152-170` — hàm bỏ dấu tiếng Việt `fold`, lọc `visible`, `groupTitle`, flatten `historyGroups`.
  - `src/screens/wappi/workspace.tsx:744-754` — biến đổi regex camelCase hóa i18n key trong `AnswerDetails`.
- **Quy tắc bị vi phạm**: `docs/architecture.md`; `wattprint-nextjs/docs/project-structure.md` §1.2, §3 (tầng screen chỉ làm lắp ghép, domain logic nằm trong `features/<name>/` để kiểm thử thuần JS không cần mount UI).
- **Vấn đề**: Logic nghiệp vụ quan trọng (tính tiền tiết kiệm, phân bậc, kiểm tra chu kỳ, gom nhóm, quy đổi công suất sang tiền năm) bị trộn với JSX nên khó kiểm thử độc lập, dễ sai lệch giữa các màn hình, và chạy lại mỗi lần component re-render.
- **Cách sửa cụ thể**:
  - `src/features/plan/builder.ts` (+ `builder.test.ts`): gom `isCycleMatched`, `buildOpportunities`, `summarizeSelection`, `buildCreatePlanInput`.
  - `src/features/plan/presentation.ts`: bổ sung `summarizePlanHistory(records, bill)` cho `plan/history.tsx` và `planMetrics(plan, record, today)` cho `plan-progress.tsx`.
  - `src/screens/now/device-mix-data.ts` (hoặc `src/features/devices/device-mix.ts`): gom trọn phần `MIN_SHARE` + `rest` + `treemapRects` vào 1 hàm thuần duy nhất `buildDeviceMixTiles(...)`, bỏ logic chia lại trong `device-mix.tsx`.
  - `src/features/energy/now-summary.ts`: tách logic giải quyết `usage`, `cost`, `readingsReady`, `canShowMeasurements`.
  - `src/features/stats/rooms.ts`: chuyển `buildBarBreakdown` vào đây.
  - `src/features/stats/days.ts`: bổ sung `standbyEstimates(watts, price)`, `periodDelta(current, previous)`, `resolveCycleStart(now, bill)`.
  - `src/features/alerts/presentation.ts`: chuyển `watchPeriods`, `homeAlertIcons`, `formatWatchSubtitle`.
  - `src/features/devices/forecast-math.ts`: trả trực tiếp `lastForecastDate` trong kết quả của `buildDeviceDailyBars` thay vì để `detail.tsx` phải `.replace('forecast-', '')`.
  - `src/features/copilot/history.ts`: chuyển `fold` (hoặc tách `foldVietnamese` sang `src/lib/text.ts` nếu muốn đồng bộ search không dấu cho cả `features/devices/pricing.ts` `filterDevices` — **cần kiểm** yêu cầu sản phẩm) và `buildConversationRows`.

---

#### `LOGIC-02` · **SHOULD** — File helper format nằm trong `src/screens/money/format-helpers.ts` thay vì `src/lib/` và `src/features/billing/`

- **Vị trí**: `src/screens/money/format-helpers.ts:1-47` (được import bởi `money/{index,bills,forecast,forecast-summary,past-bills-view,device-forecast-sheet,how-forecast-sheet}.tsx`).
- **Quy tắc bị vi phạm**: `docs/architecture.md:29` (`src/lib/format.ts` cho format dùng chung), `expo-project-structure`.
- **Vấn đề**: Chứa cả các hàm format tổng quát toàn app (`formatSignedPercent`, `formatSignedCurrency`, `formatVnTime`) lẫn hàm format chu kỳ hóa đơn (`formatCycleMonth`, `formatBarMonth`, `formatCycleRange`), nằm trong `src/screens/money/` không có unit test riêng và khiến các màn hình khác (`stats`, `devices`) tự copy lại thay vì dùng chung.
- **Cách sửa cụ thể**: Chuyển `formatSignedPercent`, `formatSignedCurrency`, `formatVnTime` vào `src/lib/format.ts` (+ test ở `src/lib/format.test.ts`); chuyển `formatCycleMonth`, `formatBarMonth`, `formatCycleRange` vào `src/features/billing/format.ts` (+ `format.test.ts`); xóa `src/screens/money/format-helpers.ts`.

---

### Nhóm E — Sample Data lẫn với Code Thật (`SAMPLE-*`)

#### `SAMPLE-01` · **MUST** — Sample data trộn vào logic query của component thật & rò vào query cache trong test

- **Vị trí**:
  - `src/screens/plan/plan-progress.tsx:97,115,131-133` (dùng `asOf !== undefined` làm cờ tắt `useQueries` cho sample từ `src/screens/plan/index.tsx:154` và `src/screens/plan/new.tsx:184`)
  - `src/screens/stats/stats.test.tsx:24,160,274,291,326,350-351` (import `SAMPLE_POWER_SERIES` từ production preview file `./sample` rồi ghi thẳng vào `QueryClient`)
- **Quy tắc bị vi phạm**: `docs/architecture.md:50-51` ("Tests import their own fixtures from `src/features/<name>/fixtures.ts`"); `docs/data-fetching.md:3,35-36` ("Keep the sample out of the query cache").
- **Vấn đề**:
  - `PlanProgress` vừa là component hiển thị preview vừa tự gọi `useQueries(deviceQuery)` dựa vào điều kiện ngầm `asOf !== undefined ? [] : ...`. Chỉ cần quên truyền `asOf` ở một chỗ preview là nó sẽ bắn request thật với `id = 'sample-ac'`!
  - `stats.test.tsx` trộn lẫn dữ liệu preview UI (`src/screens/stats/sample.ts`) với test fixtures, khiến sửa dữ liệu minh họa UI sẽ làm vỡ unit test.
- **Cách sửa cụ thể**:
  1. Đưa `useQueries(deviceIds.map(deviceQuery))` lên tầng screen thật (`CurrentPlan`, `PlanDetail`), truyền kết quả dạng `deviceDaysById?: ReadonlyMap<string, DeviceDay[]>` và `today: string` vào `PlanProgress` thuần presentational. Bỏ nhánh `asOf !== undefined` khỏi `PlanProgress`.
  2. Tạo `src/features/stats/fixtures.ts` cho `stats.test.tsx` và xóa import `./sample` khỏi file test.

---

#### `SAMPLE-02` · **SHOULD** — File `sample.ts` rải rác trong 4 screen và thực thi tính toán ở top-level khi import module

- **Vị trí**:
  - `src/screens/stats/sample.ts:61,63,80-81,119-132` (gọi `buildDailyTrend(...)!`, `comparePeriods(...)!`, `cumulative(...)`, `buildRangeSeries(...)` ở module load, có non-null assertion `!`)
  - `src/screens/money/sample.ts:38-69` (khởi tạo 4 mảng 30 phần tử ở module load)
  - `src/screens/devices/sample.ts:1-60`, `src/screens/plan/sample.ts:1-104`
- **Quy tắc bị vi phạm**: `docs/performance.md` §5 (tránh tính toán thừa khi tải module/startup).
- **Vấn đề**: Dù người dùng có đủ dữ liệu thật và không bao giờ mở `PreviewState`, việc import `stats/index.tsx`, `stats/usage.tsx`, `money/index.tsx` vẫn chạy ngay toàn bộ phép tính dựng dữ liệu mẫu ở top-level module. Các mốc ngày tĩnh (`2026-11-15`, `2026-12-01`) cũng nằm rải rác ở 4 nơi.
- **Cách sửa cụ thể**: Đổi các hằng tính toán trong `stats/sample.ts` và `money/sample.ts` sang factory hàm lazy (`buildSamplePowerSeries()`, `buildSampleUsageTrend()`, `buildSampleForecastChart()` — chỉ gọi bên trong nhánh `PreviewState`), bỏ non-null assertion `!` ở top-level. Cân nhắc đặt tên nhất quán `preview-data.ts` để phân biệt rạch ròi với test `fixtures.ts`.

---

### Nhóm F — Code lặp (`DUP-*`)

#### `DUP-01` · **MUST** — Trùng lặp `formatSignedPercent` (3 nơi, lệch hành vi `−0%`) và `formatVnTime` (3 nơi)

- **Vị trí**:
  - `formatSignedPercent` / `signedPercent`:
    - `src/screens/money/format-helpers.ts:4-9`
    - `src/screens/stats/index.tsx:79-85` *(lỗi: `-0.001` làm tròn `0%` nhưng vẫn gắn dấu `−` -> `−0%`)*
    - `src/screens/stats/usage.tsx:43-49` *(lỗi tương tự)*
  - `formatVnTime` / `HH:mm` `VN_TIMEZONE`:
    - `src/screens/money/format-helpers.ts:35-42`
    - `src/features/devices/power-runs.ts:63-70` (được `devices/{index,detail,runs}.tsx` dùng)
    - `src/screens/stats/index.tsx:67-72` (tạo inline `new Intl.DateTimeFormat(...)` giống hệt)
- **Quy tắc bị vi phạm**: DRY, `docs/architecture.md:29`, `vercel-react-native-skills` (`js-hoist-intl`).
- **Vấn đề**: Copy-paste cùng một hàm format ở nhiều nơi dẫn đến sai khác tinh vi (`−0%` vs `0%`) và khởi tạo `Intl.DateTimeFormat` lặp lại.
- **Cách sửa cụ thể**: Hợp nhất cả hai vào `src/lib/format.ts` (`formatSignedPercent` xử lý chuẩn `0%` không dấu, `formatVnTime` dùng formatter được cache theo `locale`), thay toàn bộ các chỗ gọi ở `money`, `stats`, `devices`, và xóa các bản trùng lặp.

---

#### `DUP-02` · **SHOULD** — Lặp lại nhiều khối hook/UI/mapping giữa các màn hình

- **Vị trí**:
  - Online subscription (`subscribeOnline`/`isOnline`/`useSyncExternalStore`): `src/screens/wappi/workspace.tsx:72-73,169` và `src/screens/wappi/voice.tsx:39,41,99`.
  - Speech playback pipeline (`createSpeechQueue` + `AbortController` + fallback `readAnswer`): `src/screens/wappi/workspace.tsx:321-340` và `src/screens/wappi/voice.tsx:115-185`.
  - Wappi consent check: `src/screens/wappi/workspace.tsx:94-96` và `src/screens/wappi/voice.tsx:235`.
  - Guard trạng thái `home` (5 lần y hệt): `src/screens/stats/index.tsx:259-273`, `usage.tsx:279-285`, `rooms.tsx:265-271`, `standby.tsx:142-148`, `peers.tsx:154-160`.
  - `CONFIDENCE_VARIANT`: `src/screens/money/forecast-summary.tsx:18-22` và `src/screens/money/device-forecast-sheet.tsx:32-36`.
  - `vsLast` Badge JSX: `src/screens/money/forecast-summary.tsx:44-56` và `167-179`.
  - `TIER_DOTS` màu bậc thang tự copy thứ tự từ `TierLadder`: `src/screens/money/index.tsx:49`.
  - `DetailHeader` lặp 2–3 lần trong cùng 1 screen: `src/screens/devices/detail.tsx:243-249,302-308`, `src/screens/devices/runs.tsx:107-113,142-148,175-181`, `src/screens/alerts/index.tsx:211-225,419-424`.
  - Dùng ké key i18n `money.refreshFailed` ở màn hình khác: `src/screens/now/index.tsx:107`, `src/screens/activity/index.tsx:63` (trong khi `src/screens/plan/plan-page.tsx:42` thiếu hẳn `onError` snackbar khi pull-to-refresh lỗi).
- **Quy tắc bị vi phạm**: `docs/components.md` §8, DRY.
- **Vấn đề**: Khi cần sửa 1 hành vi chung (đổi màu tier, sửa xử lý offline/home guard, sửa fallback TTS), phải sửa đồng thời ở 2–5 file dễ sót.
- **Cách sửa cụ thể**:
  1. Tạo `src/hooks/use-online.ts` (`useOnline()`).
  2. Tách `src/features/copilot/hooks/use-read-aloud.ts` và `hasWappiConsent` trong `src/features/privacy/consent.ts`.
  3. Tạo `src/screens/stats/stats-page.tsx` bọc chung `DetailHeader` + `home` guard + `ScrollView` + `useSafeAreaInsets` cho 4 màn hình chi tiết của `stats`.
  4. Tách `CONFIDENCE_VARIANT` sang `src/features/billing/presentation.ts`, `TIER_COLOR_TOKENS` sang `src/features/billing/tier-colors.ts` (dùng chung cho `TierLadder` và `money/index.tsx`), và `<ForecastDeltaBadge />` cho `money/`.
  5. Gộp phần vỏ `<View><DetailHeader />{body}</View>` làm 1 chỗ duy nhất trong `devices/detail.tsx`, `devices/runs.tsx`, `alerts/index.tsx`.
  6. Dùng chung key `errors.refreshFailed` và bổ sung `onError` snackbar cho `PlanPage`.

---

### Nhóm G — Hiệu năng List, Re-render & Cache (`PERF-*`)

#### `PERF-01` · **MUST** — Đặt `key` prop trên phần tử lặp bên trong row của `FlashList` (phá cơ chế recycle)

- **Vị trí**:
  - `src/screens/activity/index.tsx:106-112` (`item.runs.map((run) => <ActivityRunRow key={`${run.device}.${run.start}`} ... />)`)
  - `src/screens/wappi/chat-thread.tsx:176-189` (`cited.map(({ n, title }) => <Button key={n} ... />)`) — trong khi dòng 202 và 318 cùng file đã dùng `getMappingKey(...)` nhưng lại quên dòng 178!
- **Quy tắc bị vi phạm**: `docs/performance.md:41,149` ("Do not put `key` props on item components or their children; they stop recycling. When `map` needs keys inside a row, use `useMappingHelper`").
- **Vấn đề**: `key` thủ công bên trong item của `FlashList` buộc FlashList tạo/hủy native view thay vì tái sử dụng khi cuộn.
- **Cách sửa cụ thể**:
  1. Ở `src/screens/activity/index.tsx`: tốt nhất là flatten `activityByHour` thành mảng phẳng `Array<{ kind: 'hour'; ... } | { kind: 'run'; ... }>` dùng `getItemType` để mỗi dòng chỉ có 1 item gọn nhẹ; nếu giữ nguyên nhóm theo giờ thì tách `ActivityHourRow` và dùng `getMappingKey` từ `useMappingHelper()`.
  2. Ở `src/screens/wappi/chat-thread.tsx:178`: đổi `key={n}` thành `key={getMappingKey(n, index)}`.

---

#### `PERF-02` · **MUST** — `toggleReading` phá vỡ `memo(AnswerCard)` mỗi token streaming + `AnswerCard` quá nặng & rò `setTimeout`

- **Vị trí**:
  - `src/screens/wappi/workspace.tsx:352-360,406-432,473-489`
  - `src/screens/wappi/chat-thread.tsx:64-129,199,223,319`
- **Quy tắc bị vi phạm**: `vercel-react-native-skills` (`list-performance-callbacks`, `list-performance-item-memo`, `list-performance-item-expensive`, `list-performance-inline-objects`), `docs/performance.md` §2.
- **Vấn đề**:
  - `workspace.tsx:353-360`: `toggleReading` phụ thuộc `[messages, reading, ...]`. Mỗi lần stream thêm tin nhắn / cập nhật `messages`, `toggleReading` tạo closure mới -> prop `read` đổi ở **mọi** `AnswerCard` -> phá vỡ `memo(AnswerCard)` (trái với chính comment dòng 387 đã cố bảo vệ `retry`/`followUp` bằng ref!).
  - `workspace.tsx:406`: `renderItem` không memo/ổn định, còn `extraData={lastId}` thiếu `reading`/`ended`/`focused`/`online`.
  - `chat-thread.tsx:125`: `setTimeout(() => setCopiedId(...), 2000)` không được dọn khi component unmount hoặc khi FlashList recycle row sang `message.id` khác.
  - `chat-thread.tsx:199,223,319`: tạo đối tượng animation `FadeIn.duration(...).reduceMotion(...)` inline mỗi lần render.
- **Cách sửa cụ thể**:
  1. Đổi signature prop `read?: (id: string, text: string) => void` để `toggleReading` ở `workspace.tsx` không cần tra `messages.find(...)` (chỉ đọc `readingRef.current`), giữ reference hàm ổn định qua mọi token streaming.
  2. Lưu `timeoutRef` trong `AnswerCard`, clear trong cleanup `useEffect`, và đồng bộ reset khi `message.id` đổi.
  3. Hoist các preset `FadeIn` ra module scope của `answer-card.tsx` (hoặc truyền `entering` hằng số).

---

#### `PERF-03` · **MUST** — `SectionList` chưa tối ưu cho danh sách vô hạn ở `alerts/index.tsx` & lặp tính toán 3 lần mỗi render

- **Vị trí**: `src/screens/alerts/index.tsx:150-155,169-171,237-311,356,364`.
- **Quy tắc bị vi phạm**: `docs/performance.md:30`, `docs/data-fetching.md:37` (FlashList v2 cho list có thể dài hàng trăm dòng), `vercel-react-native-skills` (`list-performance-virtualize`, `list-performance-callbacks`, `list-performance-item-expensive`), `vercel-react-best-practices` (`js-combine-iterations`).
- **Vấn đề**:
  - Dùng `SectionList` (chậm hơn FlashList khi phân trang nhiều trang qua `useInfiniteQuery`).
  - `inbox.data?.pages.flatMap((page) => page.alerts)` chạy lặp **3 lần** trong cùng một lần render (dòng 150, 169, 239) cùng `groupAlerts(...)` inline trong prop `sections`.
  - `renderItem`, `renderSectionHeader`, `keyExtractor`, `ListHeaderComponent`, `ListEmptyComponent`, `ListFooterComponent` đều khai báo inline mỗi render; mỗi item lại bọc `<ListGroup>` riêng lẻ.
  - `alertCopy(selected, t, locale, daily, bill.data)` gọi lặp **2 lần** trên dòng 356 và 364.
- **Cách sửa cụ thể**:
  1. Chuyển inbox sang `FlashList` trong `src/screens/alerts/alert-inbox-list.tsx` với mảng phẳng `header | alert` + `getItemType` + `keyExtractor` hoisted + component `AlertInboxRow` tách riêng + `onSelectAlert` ổn định.
  2. Tính `allAlerts` 1 lần và `selectedCopy` 1 lần trước khi truyền vào `AlertSheet`.

---

#### `PERF-04` · **SHOULD** — Đọc `.value` thay `.get()` với Reanimated khi bật React Compiler, animate layout property & `setState` trong render

- **Vị trí**: `src/screens/wappi/workspace.tsx:166-168,399-404`.
- **Quy tắc bị vi phạm**: `vercel-react-native-skills` (`react-compiler-reanimated-shared-values`, `animation-gpu-properties`), `vercel-react-best-practices` (`rerender-derived-state-no-effect`).
- **Vấn đề**:
  - Dòng 167 đọc `keyboard.height.value` thay vì `.get()` dù project bật `experiments.reactCompiler: true` (trong khi cùng file dòng 211/233/248/258 đã dùng `blankSpace.set(...)`).
  - Dòng 167 animate `paddingBottom` (layout property) mỗi frame bàn phím thay vì `transform`.
  - Dòng 399–404 gọi `setWasReplying` và `setUnseen` trực tiếp trong thân render.
- **Cách sửa cụ thể**:
  1. Đổi `keyboard.height.value` -> `keyboard.height.get()` (**cần kiểm** kiểu `SharedValue` mà phiên bản `react-native-keyboard-controller` hiện cài trả về có phương thức `.get()`).
  2. Đánh giá chuyển hiệu ứng nâng vùng trống sang `transform: [{ translateY }]` và đo release build trên máy thật theo `docs/performance.md` §1.
  3. Bỏ state `wasReplying` và `setState` trong render; đặt `setUnseen(true)` ngay trong callback `done` của `useChat` khi `!atEndRef.current`.

---

#### `PERF-05` · **SHOULD** — `FlashList` ở `activity` & `conversation-sheet` chưa hoist props/row; màn hình tổng hợp tập trung quá nhiều query gây re-render diện rộng

- **Vị trí**:
  - `src/screens/activity/index.tsx:85-116` (`data={activityByHour(activity.data)}`, `keyExtractor`, `renderItem`, `contentContainerStyle` inline)
  - `src/screens/wappi/conversation-sheet.tsx:201-276` (`renderItem` 65 dòng inline, `ListEmptyComponent` inline, filter + `historyGroups` + `flatMap` chạy mỗi lần gõ phím search)
  - `src/screens/now/index.tsx:52-254` (**10 `useQuery`** trong cùng `NowContent` -> 1 query phụ như `weather` hoặc `plan` đổi sẽ re-render cả `Headline`, `DeviceMix`, `ActivityList`)
  - `src/screens/money/index.tsx:136-488` (**5 `useQuery`** trong cùng `MoneyContent` -> `past` hoặc `plan` đổi sẽ re-render `TierLadder` SVG và danh sách VAT)
- **Quy tắc bị vi phạm**: `docs/performance.md` §2, `vercel-react-native-skills` (`list-performance-inline-objects`, `list-performance-function-references`, `list-performance-callbacks`), `vercel-react-best-practices` (`rerender-memo`).
- **Cách sửa cụ thể**:
  1. Hoist `keyExtractor` ở `activity/index.tsx`; tách `ConversationRow` + `ConversationRenameRow` cho `conversation-sheet.tsx` với callback hoisted.
  2. Đẩy các query độc lập xuống section riêng (`WeatherSection`, `PlanSection` trong `src/screens/now/`; `PastBillsSection` trong `src/screens/money/`) để khoanh vùng re-render; pull-to-refresh vẫn refetch đồng bộ qua `queryClient.refetchQueries` hoặc danh sách query keys.

---

#### `PERF-06` · **SHOULD** — Khởi tạo `new Intl.*` trong render/vòng lặp, `DeviceDetailScreen` query thừa `devicesQuery`, và thiếu refetch ở `stats`

- **Vị trí**:
  - `src/screens/wappi/chat-thread.tsx:116` (`new Intl.NumberFormat` trong render mỗi item FlashList)
  - `src/screens/wappi/conversation-sheet.tsx:159` (`new Intl.DateTimeFormat` trong `flatMap` nhóm lịch sử)
  - `src/screens/stats/index.tsx:67`, `src/screens/money/format-helpers.ts:36` (`new Intl.DateTimeFormat` mỗi lần gọi)
  - `src/screens/devices/detail.tsx:191-193,225` (gọi nguyên `useQuery(devicesQuery())` chỉ để lấy `cachedSummary` cho skeleton, thay vì đọc cache `queryClient.getQueryData(devicesKeys.list)` hoặc `placeholderData` theo `docs/data-fetching.md:31`)
  - `src/screens/stats/index.tsx:245,249-254` (thiếu `() => devices.refetch()` trong `refreshTasks` dù screen có `useQuery(roomDevicesQuery())`)
  - `src/screens/plan/plan-page.tsx:30` (default prop `tasks = []` tạo mảng mới mỗi render khi bỏ trống)
- **Quy tắc bị vi phạm**: `vercel-react-native-skills` (`js-hoist-intl`), `docs/data-fetching.md:31`, `vercel-react-best-practices` (`rerender-memo-with-default-value`).
- **Vấn đề**: Tạo `Intl.*` liên tục gây tốn CPU trong lúc cuộn; `devices/detail.tsx` tạo thêm subscription và request `devicesQuery()` không cần thiết khi mở deep-link thẳng `/devices/[id]`; kéo refresh ở `stats` không cập nhật nhãn phòng/thiết bị.
- **Cách sửa cụ thể**:
  1. Cache các `Intl.DateTimeFormat` / `Intl.NumberFormat` theo `(locale, optionsKey)` trong `src/lib/format.ts` và bỏ mọi `new Intl.*` rời rạc trong `screens/`.
  2. Ở `devices/detail.tsx`: đọc `cachedSummary` qua `useQueryClient().getQueryData<Device[]>(devicesKeys.list)?.find(...)` thay vì đăng ký `useQuery(devicesQuery())` (ghi chú rõ trong `docs/data-fetching.md` trường hợp schema detail nhiều trường hơn list row nên không dùng thẳng `Device` làm `DeviceDetail` `placeholderData`).
  3. Thêm `() => devices.refetch()` vào `refreshTasks` ở `src/screens/stats/index.tsx:249-254`.
  4. Hoist `const EMPTY_TASKS: Parameters<typeof usePullRefresh>[0] = []` ở `src/screens/plan/plan-page.tsx`.

---

### Nhóm H — Tổ chức Test & Sai lệch Tài liệu (`TEST-*`, `DOC-*`)

#### `TEST-01` · **SHOULD** — Mega-test gom nhiều screen độc lập (580–680 dòng) & thiếu test cho `PlanDetail`

- **Vị trí**:
  - `src/screens/stats/stats.test.tsx` (**679 dòng**, 27 test gom 5 màn hình: `StatsScreen`, `StatsUsageScreen`, `StatsRoomsScreen`, `StatsStandbyScreen`, `StatsPeersScreen`)
  - `src/screens/devices/devices.test.tsx` (**581 dòng**, 24 test gom 3 màn hình: `DevicesScreen`, `DeviceDetailScreen`, `DeviceRunsScreen`)
  - `src/screens/alerts/alerts.test.tsx` (342 dòng, gom `AlertsScreen`, `AddWatchSheet`, `DeviceAlertOptions`)
  - `src/screens/plan/plan-flow.test.tsx` (276 dòng, gom `CurrentPlan`, `NewPlan`, `PlanHistory` — chưa có test cho `PlanDetail`)
- **Quy tắc bị vi phạm**: `expo-project-structure` ("Colocate tests: put `foo.test.ts` next to `foo.ts` so tested files are obvious at a glance"), `docs/architecture.md:25`.
- **Vấn đề**: Khó nhận ra file nào đã có test và test nào bị thiếu (như `PlanDetail` bị lọt), trái với cách tổ chức sạch hơn ở `src/screens/money/` (`money.test.tsx`, `bills.test.tsx`, `forecast.test.tsx`).
- **Cách sửa cụ thể**:
  - Tách `stats.test.tsx` -> `index.test.tsx`, `usage.test.tsx`, `standby.test.tsx`, `peers.test.tsx` (chuyển test rooms vào `rooms.test.tsx` sẵn có).
  - Tách `devices.test.tsx` -> `index.test.tsx`, `detail.test.tsx`, `runs.test.tsx`.
  - Tách `alerts.test.tsx` -> `index.test.tsx`, `add-watch-sheet.test.tsx`, `device-alert-options.test.tsx`.
  - Tách `plan-flow.test.tsx` theo từng màn hình và bổ sung `detail.test.tsx` cho `PlanDetail`.

---

#### `DOC-01` · **MINOR** — Tài liệu kiến trúc & hiệu năng của Expo lệch với code thật

- **Vị trí đối chiếu**:
  - `docs/architecture.md:23,43` ghi `features/<name>/screens/*-screen.tsx` nhưng toàn bộ 8 nhóm screen thực tế nằm ở `src/screens/<name>/` và không file nào có hậu tố `-screen.tsx`.
  - `docs/performance.md:46,147-148` khẳng định *"no list in the repo is checked against these rules now"* và Wappi FlashList dùng `maintainVisibleContentPosition` + `startRenderingFromBottom`, trong khi `src/screens/wappi/workspace.tsx:473-489` dùng `initialScrollIndex` và comment dòng 484 giải thích vì sao **không** dùng `startRenderingFromBottom`.
- **Quy tắc bị vi phạm**: `AGENTS.md:39-44` (yêu cầu giữ rule, doc và code đồng bộ, mọi tuyên bố `verified:` phải đúng thực tế).
- **Vấn đề**: Agent và lập trình viên mới đọc docs sẽ bị dẫn sai hướng so với code thật đang chạy.
- **Cách sửa cụ thể**: Sau khi thống nhất chuẩn refactor, cập nhật đồng bộ `docs/architecture.md`, `docs/performance.md`, `docs/data-fetching.md` và `eslint.boundaries.js` trong cùng đợt thay đổi.

---

## 3. BẢNG PHỤ — Kiểm kê toàn bộ 85 file trong phạm vi

### 3.1. `src/screens/{now,activity,devices,money,stats,plan,alerts,wappi}` (65 file)

| File | Số dòng | Kết quả (OK / ID vấn đề) |
| --- | ---: | --- |
| `src/screens/activity/activity.test.tsx` | 56 | OK |
| `src/screens/activity/index.tsx` | 132 | `ARCH-01`, `ARCH-03`, `DUP-02`, `PERF-01`, `PERF-05` |
| `src/screens/alerts/add-watch-sheet.tsx` | 426 | `ARCH-01`, `SIZE-02`, `COMP-02`, `LOGIC-01` |
| `src/screens/alerts/alerts.test.tsx` | 342 | `TEST-01` |
| `src/screens/alerts/device-alert-options.tsx` | 98 | `ARCH-01` |
| `src/screens/alerts/index.tsx` | 429 | `ARCH-03`, `ROUTE-01`, `ROUTE-03`, `SIZE-02`, `LOGIC-01`, `DUP-02`, `PERF-03` |
| `src/screens/alerts/watch-details-sheet.tsx` | 114 | `COMP-01` |
| `src/screens/devices/detail.tsx` | 541 | `ARCH-01`, `SIZE-02`, `COMP-01`, `LOGIC-01`, `DUP-01`, `DUP-02`, `PERF-06` |
| `src/screens/devices/device-list.tsx` | 100 | `COMP-01` |
| `src/screens/devices/devices.test.tsx` | 581 | `TEST-01` |
| `src/screens/devices/index.tsx` | 163 | `DUP-01` |
| `src/screens/devices/runs.tsx` | 262 | `SIZE-03`, `DUP-01`, `DUP-02` |
| `src/screens/devices/sample.ts` | 60 | `SAMPLE-02` |
| `src/screens/money/bills.test.tsx` | 110 | OK |
| `src/screens/money/bills.tsx` | 94 | `ROUTE-03`, `LOGIC-02`, `DUP-01` |
| `src/screens/money/device-forecast-sheet.tsx` | 229 | `COMP-02`, `LOGIC-02`, `DUP-02` |
| `src/screens/money/forecast-summary.tsx` | 278 | `SIZE-03`, `LOGIC-02`, `DUP-02` |
| `src/screens/money/forecast.test.tsx` | 301 | OK |
| `src/screens/money/forecast.tsx` | 352 | `ROUTE-03`, `SIZE-03`, `LOGIC-02`, `DUP-01` |
| `src/screens/money/format-helpers.ts` | 47 | `LOGIC-02`, `DUP-01`, `PERF-06` |
| `src/screens/money/how-forecast-sheet.tsx` | 163 | `COMP-02`, `LOGIC-02` |
| `src/screens/money/index.tsx` | 498 | `SIZE-02`, `LOGIC-02`, `DUP-01`, `DUP-02`, `PERF-05` |
| `src/screens/money/money.test.tsx` | 283 | OK |
| `src/screens/money/past-bills-view.tsx` | 217 | `SIZE-03`, `LOGIC-02` |
| `src/screens/money/sample.ts` | 108 | `SAMPLE-02` |
| `src/screens/now/activity-list.tsx` | 140 | `ARCH-01`, `ARCH-03`, `SIZE-03`, `COMP-01` |
| `src/screens/now/device-mix-data.test.ts` | 12 | OK |
| `src/screens/now/device-mix-data.ts` | 31 | `LOGIC-01` |
| `src/screens/now/device-mix.test.tsx` | 25 | OK |
| `src/screens/now/device-mix.tsx` | 143 | `LOGIC-01` |
| `src/screens/now/index.tsx` | 263 | `ARCH-03`, `COMP-01`, `LOGIC-01`, `DUP-02`, `PERF-05` |
| `src/screens/now/now.test.tsx` | 446 | OK |
| `src/screens/now/plan-card.tsx` | 67 | OK |
| `src/screens/now/use-prefetch-tabs.test.tsx` | 41 | OK |
| `src/screens/now/use-prefetch-tabs.ts` | 26 | OK |
| `src/screens/now/weather-pill.tsx` | 139 | `ARCH-04`, `SIZE-03` |
| `src/screens/plan/history.tsx` | 214 | `ROUTE-02`, `COMP-02`, `LOGIC-01` |
| `src/screens/plan/index.tsx` | 160 | `ARCH-03`, `SAMPLE-01` |
| `src/screens/plan/new.tsx` | 517 | `ARCH-03`, `SIZE-02`, `LOGIC-01`, `SAMPLE-01` |
| `src/screens/plan/plan-flow.test.tsx` | 276 | `TEST-01` |
| `src/screens/plan/plan-page.tsx` | 61 | `SIZE-03`, `DUP-02`, `PERF-06` |
| `src/screens/plan/plan-progress.tsx` | 331 | `ARCH-03`, `SIZE-03`, `COMP-02`, `LOGIC-01`, `SAMPLE-01` |
| `src/screens/plan/sample.ts` | 104 | `SAMPLE-02` |
| `src/screens/stats/index.tsx` | 460 | `ROUTE-03`, `SIZE-02`, `DUP-01`, `DUP-02`, `PERF-06` |
| `src/screens/stats/peer-scale.test.tsx` | 46 | OK |
| `src/screens/stats/peer-scale.tsx` | 112 | OK |
| `src/screens/stats/peers.tsx` | 214 | `SIZE-03`, `DUP-02` |
| `src/screens/stats/rooms.test.tsx` | 90 | OK |
| `src/screens/stats/rooms.tsx` | 416 | `ROUTE-03`, `SIZE-02`, `COMP-01`, `LOGIC-01`, `DUP-02` |
| `src/screens/stats/sample.ts` | 169 | `SAMPLE-01`, `SAMPLE-02` |
| `src/screens/stats/standby.tsx` | 226 | `SIZE-03`, `LOGIC-01`, `DUP-02` |
| `src/screens/stats/stats-icons.tsx` | 60 | OK |
| `src/screens/stats/stats.test.tsx` | 679 | `SAMPLE-01`, `TEST-01` |
| `src/screens/stats/usage.tsx` | 452 | `SIZE-02`, `COMP-01`, `COMP-02`, `LOGIC-01`, `DUP-01`, `DUP-02` |
| `src/screens/wappi/chat-thread.tsx` | 333 | `SIZE-03`, `COMP-01`, `PERF-01`, `PERF-02`, `PERF-06` |
| `src/screens/wappi/composer.tsx` | 123 | `COMP-01`, `COMP-02` |
| `src/screens/wappi/consent-sheet.tsx` | 62 | `ARCH-01`, `SIZE-03` |
| `src/screens/wappi/conversation-sheet.tsx` | 287 | `SIZE-03`, `COMP-01`, `LOGIC-01`, `PERF-05`, `PERF-06` |
| `src/screens/wappi/feedback-sheet.tsx` | 39 | `SIZE-03`, `COMP-01`, `COMP-02` |
| `src/screens/wappi/index.tsx` | 50 | OK |
| `src/screens/wappi/jump-to-latest.tsx` | 39 | OK |
| `src/screens/wappi/voice.test.tsx` | 269 | OK |
| `src/screens/wappi/voice.tsx` | 271 | `ARCH-02`, `ROUTE-01`, `DUP-02` |
| `src/screens/wappi/wappi.test.tsx` | 488 | OK |
| `src/screens/wappi/workspace.tsx` | 819 | `ARCH-02`, `SIZE-01`, `LOGIC-01`, `DUP-02`, `PERF-02`, `PERF-04`, `DOC-01` |

### 3.2. Các route tương ứng trong `src/app/` (20 file)

| File | Số dòng | Kết quả (OK / ID vấn đề) |
| --- | ---: | --- |
| `src/app/(app)/(tabs)/devices.tsx` | 5 | OK |
| `src/app/(app)/(tabs)/index.tsx` | 5 | OK |
| `src/app/(app)/(tabs)/money.tsx` | 5 | OK |
| `src/app/(app)/(tabs)/stats.tsx` | 5 | OK |
| `src/app/(app)/(tabs)/wappi.tsx` | 5 | OK |
| `src/app/(app)/activity.tsx` | 5 | OK |
| `src/app/(app)/alerts.tsx` | 1 | `ROUTE-01`, `ROUTE-03` |
| `src/app/(app)/devices/[id]/index.tsx` | 9 | OK |
| `src/app/(app)/devices/[id]/runs.tsx` | 9 | OK |
| `src/app/(app)/money/bills.tsx` | 1 | `ROUTE-03` |
| `src/app/(app)/money/forecast.tsx` | 1 | `ROUTE-03` |
| `src/app/(app)/plan.tsx` | 3 | `ROUTE-03` |
| `src/app/(app)/plan/[id].tsx` | 8 | `ROUTE-02` |
| `src/app/(app)/plan/history.tsx` | 3 | `ROUTE-03` |
| `src/app/(app)/plan/new.tsx` | 8 | OK |
| `src/app/(app)/stats/peers.tsx` | 5 | OK |
| `src/app/(app)/stats/rooms.tsx` | 5 | OK |
| `src/app/(app)/stats/standby.tsx` | 5 | OK |
| `src/app/(app)/stats/usage.tsx` | 5 | OK |
| `src/app/(app)/wappi/voice.tsx` | 3 | `ROUTE-01`, `ROUTE-03` |
