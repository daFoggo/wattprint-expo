# Audit kiến trúc toàn repo wattprint-expo

Ngày 2026-12-15, commit `454e34c`. Chỉ đọc, không sửa code. Chuẩn đối chiếu: `docs/project-structure.md` của wattprint-nextjs.

## 1. Kết luận

Cách chia feature đã đúng: không feature nào import feature khác. Cảm giác "bẩn" đến từ tầng `src/screens` và từ các thư mục phẳng:

- `src/screens` chứa phần lớn UI nhưng bên trong không có luật: 11 import chéo giữa các màn, màn hình nằm lẫn với mảnh giao diện, 14 file cùng tên `index.tsx`.
- ESLint chỉ chặn một phần ranh giới. Các lối vòng ở ARCH-02 đều qua lint.
- `src/components` (24 file nguồn ở cấp một) và `src/lib` (21 file nguồn) không chia nhóm.
- Docs mô tả cấu trúc không tồn tại (`features/<name>/screens/*-screen.tsx`).

Có 26 vấn đề: 7 MUST, 12 SHOULD, 7 MINOR. Nên xử lý ARCH-05 trước, vì đó là lỗi hành vi (nháp chat còn lại sau khi đăng xuất) chứ không phải chuyện sắp xếp.

### Phần đã tốt, giữ nguyên

| Điểm | Cách kiểm |
| --- | --- |
| Không feature nào import feature khác, `src/screens` hay `src/app` | Dựng đồ thị import toàn repo: 0 vi phạm |
| Không có barrel | Đồ thị import |
| Route mỏng, trừ `(app)/_layout.tsx` (ARCH-10) | Xem các file trong `src/app` |
| Tên file kebab-case, trừ hai file JSON (ARCH-20) | Liệt kê từ git |
| Test đặt cạnh code; `fixtures.ts` chỉ được test import | Đồ thị import |
| Ranh giới lint có test chứng minh | `scripts/boundaries.test.ts` |
| Có guard cho màu, Uniwind, config và link trong docs | `scripts/*.test.ts` |

## 2. Phát hiện

### MUST

#### ARCH-01 Màn hình import thẳng mảnh của màn hình khác

- **Quy tắc:** Next mục 3.1 (UI chỉ một trang dùng thì nằm cạnh trang đó; nhiều nơi dùng thì đưa lên scope chung).
- **Vấn đề:** có 11 import chéo trong `src/screens` và không luật nào cấm. Sửa một màn có thể làm hỏng màn khác mà nhìn cây thư mục không thấy.

| Nơi import | Lấy từ | File đích |
| --- | --- | --- |
| `src/screens/devices/index.tsx:24`, `src/screens/money/index.tsx:41`, `src/screens/now/index.tsx:32`, `src/screens/stats/index.tsx:47` | `app-header` | `src/screens/shared/app-header.tsx` |
| `src/screens/notifications/index.tsx:42` | `app-header/use-notification-account` | `src/screens/shared/use-notification-account.ts` |
| `src/screens/devices/detail.tsx:39` | `alerts/add-watch-sheet` (dùng 6 feature) | `src/screens/shared/add-watch-sheet.tsx` |
| `src/screens/devices/detail.tsx:40` | `alerts/device-alert-options` (chỉ màn này dùng) | `src/screens/devices/components/device-alert-options.tsx` |
| `src/screens/activity/index.tsx:22` | `now/activity-list` (`ActivityRunRow`, `deviceTypes`) | `src/screens/shared/activity-run-row.tsx`; `deviceTypes` vào `src/features/devices` |
| `src/screens/no-home/index.tsx:17` | `auth/demo-homes-sheet` (chỉ dùng household) | `src/features/household/components/demo-homes-sheet.tsx` |
| `src/screens/settings/home.tsx:53` | `no-home/invite-form` (chỉ dùng household) | `src/features/household/components/invite-form.tsx` |
| `src/screens/settings/privacy.tsx:41` | `wappi/consent-sheet` (chỉ dùng privacy) | `src/features/privacy/components/consent-sheet.tsx` |

`src/screens/wappi/consent-sheet.tsx:9` lấy `WappiSheet` từ `conversation-sheet.tsx:54`. Đó là khung sheet chung (tiêu đề, nút đóng, vùng cuộn). Tách nó ra `src/components/shared/sheet.tsx` trước khi chuyển `consent-sheet`, và truyền nhãn nút đóng (đang là key `wappi.close`) qua prop.

#### ARCH-02 ESLint bỏ lọt nhiều lối vi phạm ranh giới

- **Quy tắc:** Next mục 4 (ranh giới do ESLint ép, không chỉ ghi chữ).
- **Bằng chứng:** chạy chính `boundaryConfigs` của `eslint.boundaries.js` trên code thử. Mọi dòng dưới đây đều không báo lỗi.

| Code thử | Ghi chú |
| --- | --- |
| Feature gọi `import('@/features/beta/x')` hoặc `require(...)` | Luật hiện tại chỉ xét câu `import` và `export ... from` |
| `src/screens/a` import `@/screens/b` | Nguồn gốc của ARCH-01 |
| `src/app` import `@/features/x/api` | Không có khối luật nào cho `src/app` |
| `src/screens` import `@/features/x/api` | Nguồn gốc của ARCH-03 |
| `src/components` import `@/lib/session` | Next mục 4, luật 4 cấm việc này |
| `src/env.ts` import `./lib/http` | `docs/architecture.md` mới ghi nhận là chỉ xét alias |

- **Cách sửa:** thêm luật R1 đến R5 ở mục 5, mỗi luật một ca thử trong `boundaries.test.ts`.
- **Lưu ý:** `eslint.config.js` đã dùng `no-restricted-syntax` để cấm `forwardRef`. Khối khai báo sau thay hẳn khối trước, nên selector mới phải gộp vào cùng danh sách.

#### ARCH-03 Màn hình gọi thẳng `api.ts` của feature

- **Quy tắc:** Next mục 3 (trang đọc qua `queries.ts`, ghi qua `actions.ts`, không chạm `server.ts`).

| Vị trí | Đang lấy | Cách sửa |
| --- | --- | --- |
| `src/screens/app-header/push-notifications.tsx:21` | `markInboxRead` | Hook trong `src/features/notifications/hooks/use-inbox-mutations.ts` |
| `src/screens/wappi/voice.tsx:13` | `readAnswer, speakPart, streamChat, transcribe` | Hook trong `src/features/copilot/hooks` |
| `src/screens/wappi/workspace.tsx:36` | `readAnswer, speakPart, transcribe` | Dùng chung hook với `voice.tsx` |
| `src/screens/settings/home-edit-sheet.tsx:23` | Type `HomePatch` | Chuyển type sang `src/features/household/schemas.ts` |
| `src/screens/stats/index.tsx:23`, `src/screens/stats/sample.ts:1` | Type `PowerSeriesData` | Chuyển type sang `schemas.ts` của feature |

#### ARCH-04 HTTP được gọi ngoài `api.ts`

- **Quy tắc:** `docs/architecture.md` (phần Layout) ghi `api.ts` là nơi duy nhất gọi http client.
- `src/features/auth/hooks/use-forgot-password.ts:11` gọi `/users/password-reset` ngay trong hook. Tạo `src/features/auth/api.ts` với hàm `requestPasswordReset`.
- `src/features/privacy/export.ts:17-21` gọi bốn endpoint. Chuyển các lệnh fetch vào `src/features/privacy/api.ts`; `export.ts` chỉ còn ghép dữ liệu và chia sẻ file.
- `src/lib/session.ts:162,170` gọi `/notifications/devices`. Chấp nhận, vì phải xoá đăng ký máy khi token còn hiệu lực. Ghi thành ngoại lệ có tên trong luật R4.

#### ARCH-05 Nháp chat của Wappi không bị xoá khi đăng xuất

- **Quy tắc:** `docs/client-state.md`, bảng "Store scope" trước mục 7 (store theo user, gồm cả nháp, phải reset khi đăng xuất và có test).
- **Bằng chứng:** `src/features/copilot/active-thread.ts` giữ hội thoại đang mở và nháp trong bộ nhớ, khoá theo `homeId`. `reset()` chỉ được gọi ở `src/screens/wappi/wappi.test.tsx:47`. `clearUserScope()` (`src/lib/session.ts:36`) không đụng tới nó. Danh sách store theo user ở `docs/client-state.md:231` cũng thiếu nó.
- **Hậu quả:** A gõ nháp rồi đăng xuất. B ở cùng nhà đăng nhập trên máy đó khi app chưa tắt thì có thể thấy nháp của A. Kết luận này suy ra từ code, chưa dựng lại trên máy (cần kiểm).
- **Lệch chuẩn khác:** file tự viết store bằng `useSyncExternalStore`, trong khi docs quy định Zustand và web dùng `features/copilot/store.ts`.
- **Cách sửa:** chuyển sang Zustand. `src/lib` không được import feature, nên đặt store ở `src/stores/copilot-thread-store.ts` và gọi `reset()` trong `clearUserScope()`, giống `push-prompt-store`. Thêm test trong `session.test.ts`. Đây là sửa hành vi, nên để commit riêng.

#### ARCH-06 Một endpoint có nhiều feature cùng sở hữu

- **Quy tắc:** Next mục 1 và 3 (mỗi miền một nơi đọc và một schema).

| Endpoint | Nơi gọi | Cách sửa |
| --- | --- | --- |
| `/energy/overview` | `src/features/energy/api.ts:11`, `src/features/stats/api.ts:120` | Gộp `stats` vào `energy` |
| `/expected` | `src/features/energy/api.ts:28`, `src/features/stats/api.ts:47` | Như trên |
| `/energy/devices` | `src/features/devices/api.ts:15`, `src/features/stats/api.ts:162` | Bỏ `fetchRoomDevices`; màn hình truyền kết quả `devicesQuery` vào `rooms.ts` |
| `/homes/current` | `src/features/household/api.ts:25`, `src/features/privacy/api.ts:44`, `src/features/privacy/export.ts` | Màn hình dùng `homeQuery`. Phần export giữ lệnh đọc riêng vì cần schema khác |
| `/homes/current/members` | `src/features/household/api.ts:76`, `src/features/privacy/api.ts:61` | Hai hàm cùng tên `fetchMembers`, hai schema. Màn hình truyền hàm đọc của household vào export |

- **Hậu quả:** hai schema cho một endpoint có thể lệch nhau. Danh sách thiết bị được tải và lưu dưới hai cache key.
- **Lý do gộp `stats`:** web cũng để phần này trong `energy`.
- **Cần kiểm khi sửa:** `toDevice` đổi `type` sang mã icon và giữ mã gốc ở `catalogType`, còn `rooms.ts` đang nhận mã gốc. `month_kwh` đã có ở `periodKwh`. Cache key sẽ đổi, nên phải rà `src/screens/now/use-prefetch-tabs.ts` và các chỗ invalidate.

#### ARCH-07 Docs mô tả cấu trúc không có thật

- **Quy tắc:** AGENTS.md, phần Doc maintenance (rule, doc và skill phải khớp nhau).
- **Bằng chứng:** `docs/architecture.md:23,43`, `AGENTS.md:80` và `.claude/skills/wattprint-base/references/architecture.md:21` chỉ dẫn `features/<name>/screens/`. Không thư mục nào như vậy tồn tại. Agent làm theo docs sẽ tạo ra kiểu tổ chức thứ hai.
- **Cách sửa:** viết lại `docs/architecture.md` theo cây ở mục 4, rồi sửa AGENTS.md và skill trong cùng commit. Danh sách đầy đủ ở mục 6.

### SHOULD

#### ARCH-08 Màn hình và mảnh giao diện nằm lẫn trong `src/screens/<area>`

- **Quy tắc:** Next mục 3.1 (`_components` tách khỏi `page.tsx`); skill `expo-project-structure`.
- **Vấn đề:** `src/screens/settings` có 26 file cùng cấp: 6 màn, các sheet, icon và test. 14 khu dùng `index.tsx` nên tab của editor khó phân biệt. Export lẫn default và named. Tên lúc là `Money`, `Now`, lúc là `DevicesScreen`. `HomeSettingsScreen`, `NotificationsSettingsScreen` và `PrivacySettingsScreen` được export cả hai kiểu. `src/screens/plan/history.tsx` chứa hai màn.
- **Cách sửa:** mỗi màn một file `<name>-screen.tsx` với đúng một named export `XxxScreen`. Mảnh giao diện vào `src/screens/<area>/components/`. Tách `PlanDetail` ra `plan-detail-screen.tsx`.

#### ARCH-09 File route viết theo bốn kiểu

- **Bằng chứng:** hàm bọc (`(tabs)/money.tsx`), `export { default } from` (`alerts.tsx`, `settings/*`), `export { X as default } from` (`(auth)/sign-in.tsx`), import rồi `export default X` (`plan.tsx`, `wappi/voice.tsx`). Ngoài ra `plan.tsx` nằm cạnh thư mục `plan/`, còn settings dùng `settings/index.tsx`.
- **Cách sửa:** route không tham số dùng `export { XxxScreen as default } from '@/screens/...'`. Route có tham số dùng hàm bọc. Chuyển `plan.tsx` thành `plan/index.tsx`; URL giữ nguyên, nhưng cần kiểm lại điều hướng và nút back.

#### ARCH-10 Layout `(app)` tự đọc dữ liệu và chọn màn "chưa có nhà"

- **Quy tắc:** `docs/architecture.md` ("Screen logic never lives in `src/app`").
- **Bằng chứng:** `src/app/(app)/_layout.tsx` gọi `useQuery(homeQuery())` rồi trả về `NoHome` khi dữ liệu là `null`.
- **Cách sửa:** tạo `src/screens/shared/home-gate.tsx` nhận `children`. Layout chỉ ghép `HomeGate`, `Stack`, `PushNotifications` và `SnackbarHost`.

#### ARCH-11 `src/components` phẳng

- **Quy tắc:** Next mục 3.1 (`components/layout` và `components/shared`).
- **Vấn đề:** khung app, biểu đồ, ô nhập, icon và test nằm chung một cấp, 45 file.
- **Cách sửa:** chia `layout/`, `charts/`, `shared/`; giữ `states/` và `ui/`. Danh sách file ở mục 4.

#### ARCH-12 `src/lib` phẳng và có file chỉ phục vụ một nơi

- **Quy tắc:** `docs/architecture.md` ("Extract to shared only when a second feature needs it").
- 7 file đăng nhập nằm rải rác: `auth-client`, `auth-redirect`, `auth-service`, `auth-token`, `legacy-auth-storage`, `pkce`, `session`. Gom vào `src/lib/auth/`. `session` có khoảng 64 file nhắc tới, nên di chuyển bằng script và commit riêng.
- `src/lib/share-geometry.ts` chỉ `now/device-mix` dùng: chuyển vào `src/screens/now/`.
- `src/lib/token-picture.ts` chỉ feature `profile` dùng: chuyển vào `src/features/profile/`.

#### ARCH-13 Component đặt sai chủ

| File | Vấn đề | Cách sửa |
| --- | --- | --- |
| `src/features/copilot/components/wappi-avatar.tsx` | Là nhận diện thương hiệu, 6 khu màn hình dùng. Web để ở `packages/ui-patterns` | `src/components/shared/wappi/`, cùng `wappi-skia.tsx`, `wappi.avatar.json` và hai hằng `MOODS`, `GESTURES`; `answerState` ở lại copilot |
| `src/features/alerts/components/number-stepper.tsx` | Ô tăng giảm số dùng chung (`src/screens/plan/new.tsx:33` cũng dùng), nhưng gắn key `alerts.add.*` | `src/components/shared/number-stepper.tsx`, nhãn truyền qua prop |
| `src/features/alerts/components/alert-sheet.tsx:25,67,71,74` | File component export thêm 4 hàm thuần | Chuyển sang `src/features/alerts/presentation.ts` |

#### ARCH-14 Hàm và hằng bị chép lại

| Trùng | Vị trí | Gom về |
| --- | --- | --- |
| `formatSignedPercent`, 3 bản | `money/format-helpers.ts:4`, `stats/index.tsx:79`, `screens/stats/usage.tsx:43` (tên `signedPercent`) | `lib/format.ts` |
| `formatVnTime`, 2 bản | `features/devices/power-runs.ts:63`, `money/format-helpers.ts:35` | `lib/format.ts` |
| `CONFIDENCE_VARIANT`, 3 bản | `device-forecast-card.tsx:23`, `device-forecast-sheet.tsx:32`, `forecast-summary.tsx:18` | `components/shared/confidence-badge.tsx` |
| Theo dõi mạng, 4 bản | `auth/sign-in.tsx:39`, `screens/settings/privacy.tsx:50`, `screens/wappi/voice.tsx:39`, `wappi/workspace.tsx:72` | `hooks/use-online.ts` |
| Hằng ngày, giờ (ms): 6 file khai báo riêng, 8 chỗ viết thẳng `86_400_000` | `billing/forecast.ts:24`, `copilot/history.ts:3`, `energy/activity.ts:3`, `plan/math.ts:10`, `plan/presentation.ts:6`, `stats/days.ts:3`; viết thẳng ở `alerts/presentation.ts:152`, `alerts/templates.ts:93`, `billing/hooks/use-billing-day.ts:20`, `devices/pricing.ts:84`, `notifications/inbox.ts:57`, `plan/math.ts:123`, `lib/push-device.ts:13`, `screens/settings/sessions.tsx:38` | `lib/time.ts` (web cũng có `lib/time`) |
| `vnMidnight`, 2 bản | `billing/forecast.ts:30`, `energy/api.ts:6` | `lib/time.ts` |
| `StyledSymbol`, 4 bản | `device-icon.tsx:5`, `floating-tab-bar.tsx:12`, `voice-icon.tsx:4`, `weather-pill.tsx:22` | `components/shared/styled-symbol.tsx` (`docs/components.md` quy định bọc một lần) |
| `StyledImage`, 3 bản | `avatar.tsx:8`, `floating-tab-bar.tsx:13`, `google-mark.tsx:5` | `components/shared/styled-image.tsx` |
| `asColor` và `asString`, mỗi hàm 2 bản | `line-chart.tsx:70`, `widget-charts.tsx:14`; `use-nav-theme.ts:8`, `use-tab-bar-theme.ts:5` | Một chỗ trong `lib/` |
| `strokeProps`, 2 bản | `settings-icons.tsx:6`, `stats-icons.tsx:6` | `components/shared/icons.tsx` |

`initialsOf` ở `src/screens/auth/demo-homes-sheet.tsx:33` trùng tên với `src/lib/initials.ts` nhưng khác quy tắc (lấy hai từ cuối). Đổi tên thành `homeInitials`. Không gộp, vì gộp sẽ đổi chữ hiển thị.

#### ARCH-15 Mỗi màn tự viết lại nhánh lỗi, mất mạng, đang tải

- **Bằng chứng:** 30 file `.tsx` có nhánh `fetchStatus === 'paused'` hoặc `isPaused`. `src/screens/settings/settings-query-state.tsx` đã gom sẵn nhưng chỉ hai màn cài đặt dùng.
- **Cách sửa:** chuyển nó thành `src/components/states/query-state.tsx`, chỉ thay ở những màn có nhánh giống hệt. Màn vẫn hiện dữ liệu cũ khi mất mạng thì giữ riêng.

#### ARCH-16 12 màn dài hơn 400 dòng

Chi tiết thuộc báo cáo của từng nhóm màn. Bảng này chỉ nêu hướng tách. Số `useState` và query đếm bằng grep trên cả file.

| File trong `src/screens` | Dòng | `useState` / query | Hướng tách |
| --- | --- | --- | --- |
| `wappi/workspace.tsx` | 819 | 12 / 3 | Hook ghi âm, hook đọc câu trả lời, hook cuộn; `AnswerDetails` ra file riêng |
| `settings/account.tsx` | 544 | 12 / 0 | Section hồ sơ, đăng nhập, xoá tài khoản; gom state các sheet thành một union |
| `devices/detail.tsx` | 541 | 1 / 7 | Skeleton và từng section ra `components/` |
| `settings/home.tsx` | 538 | 8 / 2 | Section thành viên và lời mời |
| `plan/new.tsx` | 517 | 5 / 6 | `PlanBuilder` ra file riêng |
| `settings/privacy.tsx` | 511 | 9 / 5 | Section quyền, lưu trữ và xoá |
| `money/index.tsx` | 498 | 0 / 5 | Thẻ hoá đơn, bậc giá, kỳ trước |
| `stats/index.tsx` | 460 | 1 / 5 | Hai thẻ biểu đồ |
| `stats/usage.tsx` | 452 | 2 / 3 | Ba thẻ ngày, tuần, kỳ |
| `alerts/index.tsx` | 429 | 5 / 4 | Tab hộp thư và tab theo dõi |
| `alerts/add-watch-sheet.tsx` | 426 | 7 / 7 | Bước chọn mẫu và bước chỉnh |
| `stats/rooms.tsx` | 416 | 1 / 4 | `RoomsBreakdown` ra file riêng |

`src/features/billing/schemas.ts` (415 dòng) chỉ khai báo schema nên chấp nhận được.

#### ARCH-17 Test và script đặt lẫn, tên test không khớp file nguồn

- `scripts/` trộn file chạy được (`contrast-report.js`, `brand-icons.py`) với 11 test. `auth-index.test.tsx` thực ra test một route; `android-text-bounds.test.ts` test một plugin. Đưa guard vào `tests/guards/`, test route vào `tests/routes/`, test plugin vào cạnh plugin. Không đặt test trong `src/app`, vì Expo Router coi file ở đó là route.
- Tên test không chỉ ra file nguồn: `src/features/alerts/recent.test.ts` (test `queries.ts`), `device-event.test.ts` (`api.ts`), `watch-input.test.ts` (`templates.ts`, `sources.ts`), `src/features/auth/hooks/auth-mutations.test.tsx`, `src/features/household/hooks/household-mutations.test.tsx`. Đổi theo tên file nguồn.
- `.claude/sdlc.json` (`tests`) có `scripts/*.test.ts`, phải sửa cùng lúc.

#### ARCH-18 Một miền có nhiều tên

| Feature | Màn hình, route | Nhóm i18n | Đề xuất |
| --- | --- | --- | --- |
| `billing` | `money` | `money` | Giữ, ghi vào bảng từ vựng |
| `copilot` | `wappi` | `wappi` | Giữ; web cũng dùng `copilot` |
| `household` | `settings/home`, `no-home` | `home`, `noHome` | Giữ, ghi vào bảng từ vựng |
| `energy`, `stats` | `now`, `stats` | `now`, `stats` | Gộp feature thành `energy` (ARCH-06) |

Đổi tên feature cho khớp route tốn nhiều công mà lợi ít. Chỉ cần một bảng từ vựng trong `docs/architecture.md`.

#### ARCH-19 Đọc tham số route trong màn hình, và chép lại cách đọc

- **Quy tắc:** `docs/architecture.md` ("params in, screen out").
- `src/screens/alerts/index.tsx:144,410` và `src/screens/wappi/voice.tsx:47` tự gọi `useLocalSearchParams`.
- `devices/[id]/index.tsx`, `devices/[id]/runs.tsx` và `plan/[id].tsx` mỗi file tự xử lý `string | string[]`.
- **Cách sửa:** đọc ở route rồi truyền prop; dùng chung `firstParam()` trong `src/lib/route-params.ts`. Với `alerts`, kiểm lại việc mở từ thông báo khi màn đang mở sẵn.

### MINOR

| ID | Vị trí | Vấn đề | Cách sửa |
| --- | --- | --- | --- |
| ARCH-20 | `src/i18n/locales/areas/noHome.{en,vi}.json` | camelCase, trái quy ước kebab-case | Đổi tên file thành `no-home.*.json`, giữ nguyên key `noHome` |
| ARCH-21 | `src/screens/now/activity-list.tsx:3`, `src/screens/devices/detail.tsx:7`, `src/app/_layout.tsx` | Thứ tự import không nhất quán | Bật `import/order`, sửa tự động trong một commit |
| ARCH-22 | `src/lib/session.ts`, `src/stores/auth-store.ts`, `src/stores/preferences-store.ts`, `src/i18n/index.ts` | `lib` và `stores` import lẫn nhau. `i18n` và `preferences-store` tạo vòng, một chiều chỉ là type | Ghi rõ chiều: `stores` chỉ dùng `lib/storage` và type. Chuyển type ngôn ngữ ra file riêng |
| ARCH-23 | `README.md:80-108`, `docs/client-state.md:269`, `docs/design-system.md:255` | Danh sách và mô tả cũ | Xem mục 6 |
| ARCH-24 | `.claude/sdlc.json`, `.claude/rules/auth.md` | `src/lib/pkce.ts` không thuộc `riskyPaths` dù là code đăng nhập | Sau ARCH-12, dùng `src/lib/auth/**` |
| ARCH-25 | `cyclePassed` (`billing/forecast.ts:40`), `maxSpeech` (`copilot/live-speech.ts:3`), `SAMPLE_PRICE_PER_KWH` (`stats/sample.ts:18`), `withoutLivePower` (`devices/fixtures.ts:97`) | Export nhưng chỉ dùng trong chính file đó | Bỏ `export` |
| ARCH-26 | `src/features/billing/queries.ts:18`; `tsconfig.json` | `currentBillQuery` là tên thứ hai của `runningBillQuery`. Alias `@/assets/*` không nơi nào dùng, còn 3 file đi bằng `../../` | Giữ một tên. Dùng alias sau khi kiểm Metro và Jest, hoặc xoá alias |

Chuyển cho người audit dữ liệu: query key của `billing`, `devices`, cohort và room devices không có `homeId`, nên phụ thuộc vào việc xoá cache khi đổi nhà (cần kiểm).

## 3. Nguyên tắc của Next.js áp dụng cho Expo

| Nguyên tắc | Áp dụng | Lý do, điều chỉnh |
| --- | --- | --- |
| Chia theo feature (vertical slice) | Nguyên | Đã làm |
| `app/` chỉ định tuyến và ghép | Có điều chỉnh | Expo Router coi file trong `src/app` là route, nên phần ghép nằm ở `src/screens`. `*-screen.tsx` tương đương `page.tsx` |
| Feature không biết route | Nguyên | Đã có lint |
| Feature không import feature khác | Nguyên | Cần bịt `import()` và `require` (ARCH-02) |
| UI một trang để ở `_components` | Có điều chỉnh | Tương đương `src/screens/<area>/components/` |
| UI nhiều trang, một miền: `features/<name>/components` | Nguyên | ARCH-01 |
| UI ghép nhiều miền, nhiều trang dùng | Có điều chỉnh | Next ghép bằng slot trong page. Expo thêm `src/screens/shared/` cho header và sheet mà nhiều màn dùng |
| `components/layout` và `components/shared` | Nguyên | ARCH-11 |
| `packages/ui` chứa primitive | Có điều chỉnh | Chỉ có một app nên để ở `src/components/ui` |
| `server.ts` | Có điều chỉnh | Tương đương `api.ts` |
| `queries.ts` | Có điều chỉnh | Key factory và `queryOptions` của TanStack thay cho `React.cache` |
| `actions.ts` | Có điều chỉnh | Tương đương `hooks/use-*-mutations.ts` |
| `schemas.ts` là nguồn duy nhất của type | Nguyên | Còn vài type nằm trong `api.ts` (ARCH-03) |
| Component của feature không import `queries.ts` | Không | Luật này giữ code server khỏi bundle client. App không có ranh giới đó |
| Component chung không import http, auth | Nguyên | Chưa có lint (ARCH-02) |
| `server-only`, DAL, `use cache`, Server Component | Không | App không render phía server. Quyền do backend kiểm |
| Không barrel | Nguyên | Đã làm |
| Trạng thái nằm ở URL trước | Có điều chỉnh | Chỉ dùng cho deep link và tham số màn. Tab và bộ lọc trong màn dùng `useState` |
| Store toàn cục tối thiểu | Nguyên | Zustand, có reset khi đăng xuất (ARCH-05) |
| Composition thay cho nhiều prop boolean | Nguyên | Skill `vercel-composition-patterns` cũng nêu |
| React 19: không `forwardRef`, dùng `use()` | Nguyên | Đã có lint cho `forwardRef` |
| Truyền promise từ server xuống client | Không | Không có Server Component |
| Tách package khi có app thứ hai | Không | Repo một app |
| Bảng quyết định "code này để đâu" | Nguyên | Thêm vào `docs/architecture.md`; bản nháp ở mục 4 |
| Test đặt trong `__tests__/` | Không | Expo để test cạnh file nguồn và đang làm đồng đều |
| Không dùng thư mục `src/` | Không | Expo hỗ trợ `src/app`, và mọi alias, docs đang theo `src/` |

Về các skill:

- `vercel-react-native-skills` có luật `imports-design-system-folder` (import qua thư mục design system). Repo đã đạt phần chính nhờ `src/components/ui`. Không nên bọc thêm `View` của React Native.
- `vercel-react-best-practices`: nhóm `server-*` và các luật dành cho trình duyệt trong `rendering-*` không áp dụng. `bundle-barrel-imports` thì repo đã đạt.
- `expo-project-structure` khuyên không cấu trúc lại app đã có. Ở đây vẫn làm vì chủ project yêu cầu (`intent.md`).

## 4. Cây thư mục đích

```
src/
  app/                       route: đọc tham số, render một màn
    (app)/plan/index.tsx     thay cho plan.tsx
  screens/
    <area>/<name>-screen.tsx một named export XxxScreen
    <area>/components/       mảnh chỉ khu này dùng
    <area>/*.ts              sample, helper, hook của khu
    shared/                  mảnh ghép nhiều feature, từ hai khu trở lên dùng
  features/<name>/           api, schemas, queries, hooks/, components/, logic thuần
  components/
    layout/  charts/  shared/  states/  ui/
  lib/
    auth/                    client, service, token, redirect, legacy-storage, pkce, session
    time.ts  route-params.ts
  hooks/  stores/  i18n/  skin/  env.ts  global.css
tests/
  guards/                    boundaries, structure, design, uniwind, config, docs-links, ...
  routes/                    auth-index
plugins/                     mỗi plugin kèm test
scripts/                     file chạy được, và app-identity.js mà app.config.ts dùng
```

### Code này để đâu

| Câu hỏi | Nơi đặt |
| --- | --- |
| Trang mới? | `src/app/...` và một `*-screen.tsx` |
| UI chỉ một khu dùng? | `src/screens/<area>/components/` |
| UI từ hai khu trở lên dùng, một feature? | `src/features/<name>/components/` |
| UI từ hai khu trở lên dùng, nhiều feature? | `src/screens/shared/` |
| UI không biết dữ liệu app? | `src/components/shared/` hoặc `src/components/charts/` |
| Header, tab bar, khoảng cách? | `src/components/layout/` |
| Gọi API? | `src/features/<name>/api.ts` |
| Hàm thuần của một miền? | `src/features/<name>/` |
| Hàm từ hai miền trở lên dùng? | `src/lib/` |

### Ánh xạ file

Test đi theo file nguồn. File không có trong bảng thì giữ nguyên chỗ.

| File cũ | File mới |
| --- | --- |
| `src/app/(app)/plan.tsx` | `src/app/(app)/plan/index.tsx` |
| `src/screens/<area>/index.tsx` (activity, alerts, devices, money, no-home, not-found, notifications, now, route-error, settings, stats, wappi) | `src/screens/<area>/<area>-screen.tsx` |
| `src/screens/plan/{index,new}.tsx` | `src/screens/plan/{current-plan,new-plan}-screen.tsx` |
| `src/screens/plan/history.tsx` | `src/screens/plan/{plan-history,plan-detail}-screen.tsx` |
| `src/screens/auth/{sign-in,forgot-password}.tsx` | `src/screens/auth/{sign-in,forgot-password}-screen.tsx` |
| `src/screens/devices/{detail,runs}.tsx` | `src/screens/devices/device-{detail,runs}-screen.tsx` |
| `src/screens/money/{bills,forecast}.tsx` | `src/screens/money/{bills,forecast}-screen.tsx` |
| `src/screens/stats/{usage,peers,rooms,standby}.tsx` | `src/screens/stats/{usage,peers,rooms,standby}-screen.tsx` |
| `src/screens/settings/{account,home,notifications,privacy,sessions}.tsx` | `src/screens/settings/{account,home,notifications,privacy,sessions}-screen.tsx` |
| `src/screens/wappi/voice.tsx` | `src/screens/wappi/voice-screen.tsx` |
| Mảnh `.tsx` còn lại trong `src/screens/<area>/` | `src/screens/<area>/components/` |
| `src/screens/app-header/index.tsx` | `src/screens/shared/app-header.tsx` |
| `src/screens/app-header/{push-notifications.tsx,use-notification-account.ts}` | `src/screens/shared/`, giữ tên |
| `src/screens/alerts/add-watch-sheet.tsx` | `src/screens/shared/add-watch-sheet.tsx` |
| `src/screens/alerts/device-alert-options.tsx` | `src/screens/devices/components/device-alert-options.tsx` |
| `ActivityRunRow` trong `src/screens/now/activity-list.tsx` | `src/screens/shared/activity-run-row.tsx` |
| `src/screens/auth/demo-homes-sheet.tsx`, `src/screens/no-home/invite-form.tsx` | `src/features/household/components/` |
| `src/screens/wappi/consent-sheet.tsx` | `src/features/privacy/components/consent-sheet.tsx` |
| `WappiSheet` trong `src/screens/wappi/conversation-sheet.tsx` | `src/components/shared/sheet.tsx` |
| `src/screens/settings/settings-query-state.tsx` | `src/components/states/query-state.tsx` |
| Hàm trùng trong `src/screens/money/format-helpers.ts` | `src/lib/format.ts`; phần còn lại giữ chỗ |
| `src/screens/settings/settings-icons.tsx`, `src/screens/stats/stats-icons.tsx`, `src/components/action-icons.tsx` | `src/components/shared/icons.tsx` |
| `src/features/stats/*` | `src/features/energy/`: gộp `api`, `schemas`, `queries`; `cohort`, `days`, `expected`, `rooms` giữ tên |
| `src/features/copilot/active-thread.ts` | `src/stores/copilot-thread-store.ts` |
| `src/features/copilot/components/wappi-{avatar,skia}.tsx`, `src/features/copilot/wappi.avatar.json` | `src/components/shared/wappi/` |
| `src/features/alerts/components/number-stepper.tsx` | `src/components/shared/number-stepper.tsx` |
| `src/components/{detail-header,screen-header,floating-tab-bar,snackbar}.tsx`, `src/components/spacing.ts` | `src/components/layout/` |
| `src/components/{bar-chart,line-chart,stack-bar}.tsx` | `src/components/charts/` |
| File còn lại ở cấp một của `src/components` | `src/components/shared/` |
| `src/lib/auth-{client,service,token,redirect}.ts` | `src/lib/auth/{client,service,token,redirect}.ts` |
| `src/lib/legacy-auth-storage.ts`, `src/lib/pkce.ts`, `src/lib/session.ts` | `src/lib/auth/{legacy-storage,pkce,session}.ts` |
| `src/lib/share-geometry.ts` | `src/screens/now/share-geometry.ts` |
| `src/lib/token-picture.ts` | `src/features/profile/token-picture.ts` |
| `src/i18n/locales/areas/noHome.*.json` | `src/i18n/locales/areas/no-home.*.json` |
| Guard trong `scripts/*.test.ts`, `scripts/guard-utils.ts` | `tests/guards/` |
| `scripts/auth-index.test.tsx` | `tests/routes/auth-index.test.tsx` |
| `scripts/android-text-bounds.test.ts` | `plugins/with-android-text-bounds.test.ts` |

### Thứ tự làm

1. Sửa lỗi ARCH-05, kèm test.
2. Thêm luật lint, tạm để mức cảnh báo.
3. Di chuyển file bằng `git mv`, không sửa logic: `lib/auth`, `components`, `screens`, `tests`. Mỗi nhóm một commit.
4. Gộp trùng lặp và endpoint: ARCH-03, 04, 06, 13, 14, 15.
5. Tách màn lớn (ARCH-16).
6. Viết lại docs và nâng mọi luật lên mức lỗi.

`pnpm lint` chạy với `--max-warnings 0`, nên ở bước 2 phải liệt kê file đang vi phạm làm ngoại lệ, rồi xoá dần.

### Rủi ro khi di chuyển

- `scripts/docs-links.test.ts` kiểm đường dẫn đặt trong dấu backtick ở docs. 76 file trong `docs/work` và `docs/superpowers` nhắc tới các khu sắp đổi chỗ. Nên đưa hồ sơ đã xong vào danh sách `HISTORICAL` của test đó thay vì sửa lịch sử.
- Báo cáo này nêu đường dẫn chưa tồn tại, nên cũng phải vào `HISTORICAL` trước khi commit. Đã có tiền lệ: `docs/work/2026-12-12-fe-logic-audit/report-`.
- 45 lệnh `jest.mock` trỏ vào `@/screens`, `@/features`, `@/components` và 46 lệnh trỏ vào `@/lib` dùng chuỗi, TypeScript không bắt được khi sai. Chạy cả bộ Jest sau mỗi nhóm.
- `riskyPaths` (`.claude/sdlc.json`) và `paths` (`.claude/rules/auth.md`) phải đổi cùng commit với `lib/auth`. Nếu không, code đăng nhập mất lớp bảo vệ.

## 5. Luật máy kiểm được

| ID | Luật | Công cụ |
| --- | --- | --- |
| R1 | `screens/<a>` chỉ import chính nó và `screens/shared`; `screens/shared` không import khu nào | `no-restricted-imports`, sinh theo thư mục như với feature |
| R2 | `src/app` không import `features`; từ `screens` chỉ lấy `*-screen` và `screens/shared` | `no-restricted-imports` |
| R3 | `src/screens` không import `@/features/*/api` | `no-restricted-imports` |
| R4 | `apiClient` chỉ dùng trong `features/*/api.ts`; ngoại lệ duy nhất là `session.ts` | `no-restricted-imports` với `importNames` |
| R5 | `components` không import `lib/auth/**`, `lib/http`; cấm `import()` và `require()` trỏ vào `@/` | `no-restricted-imports` và `no-restricted-syntax` |
| R6 | File `.tsx` nằm ngay trong `screens/<area>/` phải là `*-screen.tsx` hoặc test; đúng một named export `XxxScreen`, không default | `tests/guards/structure.test.ts` |
| R7 | Route chỉ theo một trong hai dạng ở ARCH-09 | Guard cấu trúc |
| R8 | Mảnh trong `screens/shared` phải được từ hai khu trở lên dùng, hoặc được `src/app` dùng | Guard cấu trúc, đọc câu import |
| R9 | Mỗi endpoint chỉ có một feature gọi; ngoại lệ phải ghi tên (export dữ liệu) | Guard cấu trúc, quét chuỗi trong `api.ts` |
| R10 | Tên file kebab-case, gồm cả JSON; tên test khớp một file nguồn cùng thư mục | Guard cấu trúc |
| R11 | File `.tsx` tối đa 400 dòng, trừ `components/ui` và test | `max-lines` |
| R12 | Thứ tự import | `import/order`; `eslint-config-expo` đã kèm `eslint-plugin-import` nên không thêm dependency |
| R13 | Store theo user phải được `clearUserScope()` reset | Test trong `session.test.ts` duyệt danh sách store |

Không cần luật dò hàm trùng tên, vì dễ báo nhầm. Để review bắt.

## 6. Docs nói một đằng, code một nẻo

| Docs | Docs ghi | Thực tế, cách sửa |
| --- | --- | --- |
| `docs/architecture.md:23,43`, `AGENTS.md:80`, `.claude/skills/wattprint-base/references/architecture.md:21` | `features/<name>/screens/` | Không tồn tại; màn nằm ở `src/screens` |
| `docs/architecture.md:43`, `docs/components.md:226`, `.claude/skills/wattprint-base/references/architecture.md:22` | Component của feature có tiền tố tên feature | `tier-ladder`, `range-bar`, `number-stepper`, `widget-view`, `voice-mode` không có. Nên bỏ quy tắc, vì thư mục đã cho biết feature |
| `docs/architecture.md:15` | Nhóm route `(auth)` có "demo homes" | Đó là sheet, không phải route. Thiếu `(auth)/index.tsx` |
| `docs/architecture.md:27`, `README.md:101` | `components/states` có "loading" | Không còn, và `scripts/loading-guard.test.ts` cấm |
| `docs/architecture.md`, phần Layout | Danh sách file trong `lib` | Thiếu `push-device`, `pkce`, `pricing`, `sse`, `initials`, `token-picture`, `share-geometry`; thiếu cả `src/skin` |
| `docs/architecture.md`, bảng Current features | Feature và màn dùng | Thiếu nhiều: `alerts` còn dùng ở `devices`, `privacy` còn dùng ở `wappi`. Nên bỏ cột này, vì sẽ lại cũ |
| `docs/architecture.md`, đoạn đầu | Kể lại feature thử `lab` đã xoá | Là lịch sử, không phải chuẩn. Bỏ |
| `README.md:80-108` | Chỉ nêu 2 trong 12 feature và 4 khu màn; thiếu `loading-guard`, `android-text-bounds`, `auth-index`, plugin `with-android-text-bounds.js` | Thay bằng cây rút gọn và link tới `docs/architecture.md` |
| `docs/design-system.md:255` | `AppHeader` có "home switcher" | Header chỉ hiện tên nhà |
| `docs/client-state.md:269` | "no store has a migration" | `preferences-store` ở version 2 và có `migrate`; chính file này ghi đúng ở dòng 149 |
| `docs/client-state.md:231` | Hai store theo user | Thiếu `copilotThreads` (ARCH-05). Bảng store thiếu `snackbar-store` |

## 7. Chưa kiểm

- Không chạy `pnpm lint`, `pnpm typecheck`, `pnpm test` hay `pnpm format:check` trong lượt này. Chỉ chạy thử luật ranh giới bằng ESLint.
- Không mở app trên máy. ARCH-05 suy ra từ code.
- Với hai skill `vercel-react-native-skills` và `vercel-react-best-practices`, chỉ đọc danh mục luật và `imports-design-system-folder`. Hiệu năng từng màn thuộc báo cáo khác.
- Số nơi dùng đếm bằng đồ thị import. Chuỗi trong `jest.mock` không nằm trong đồ thị.
- "OK" trong bảng phụ nghĩa là không thấy vấn đề kiến trúc (chỗ đặt, tên, ranh giới, trùng lặp đã dò). Nó không thay cho review logic bên trong file.

## 8. Bảng phụ: mọi file trong phạm vi

577 file, lấy từ `git ls-files`: `src`, `scripts`, `plugins`, file ở root, `docs/*.md` và các thư mục cấu hình. 331 file OK, 246 file có vấn đề. Cột dòng đếm ký tự xuống dòng.

- Bỏ qua theo đề bài: `src/components/ui/**` (vendored) và `src/uniwind-types.d.ts` (sinh tự động).
- Không liệt kê: `assets/`, `docs/work/`, `docs/superpowers/`, `docs/design-system/`, `docs/course/` (ảnh, hồ sơ theo ngày, bản vẽ tĩnh).
- ARCH-18 nói về tên gọi của cả miền nên không gắn vào từng file.
- Test sẽ đổi chỗ theo file nguồn thì không gắn ID riêng, trừ khi thư mục của nó là vấn đề.

| File | Dòng | Kết quả |
| --- | --- | --- |
| `.agents/skills/expo-design-system/SKILL.md` | 10 | OK |
| `.agents/skills/wattprint-base/SKILL.md` | 9 | OK |
| `.claude/rules/auth.md` | 20 | ARCH-24 |
| `.claude/rules/data-layer.md` | 19 | OK |
| `.claude/rules/state.md` | 14 | OK |
| `.claude/rules/ui.md` | 21 | OK |
| `.claude/sdlc.json` | 132 | ARCH-17, ARCH-24 |
| `.claude/settings.json` | 20 | OK |
| `.claude/skills/wattprint-base/SKILL.md` | 108 | OK |
| `.claude/skills/wattprint-base/evals/evals.json` | 149 | OK |
| `.claude/skills/wattprint-base/references/architecture.md` | 35 | ARCH-07 |
| `.claude/skills/wattprint-base/references/client-state.md` | 34 | OK |
| `.claude/skills/wattprint-base/references/components.md` | 36 | OK |
| `.claude/skills/wattprint-base/references/data-fetching.md` | 31 | OK |
| `.claude/skills/wattprint-base/references/design-system.md` | 37 | OK |
| `.claude/skills/wattprint-base/references/performance.md` | 28 | OK |
| `.claude/skills/wattprint-base/references/tooling.md` | 36 | OK |
| `.env.example` | 9 | OK |
| `.gitattributes` | 1 | OK |
| `.github/workflows/ci.yml` | 27 | OK |
| `.gitignore` | 58 | OK |
| `.husky/commit-msg` | 1 | OK |
| `.husky/pre-commit` | 1 | OK |
| `.impeccable/config.json` | 23 | OK |
| `.nvmrc` | 1 | OK |
| `.prettierignore` | 10 | OK |
| `.prettierrc` | 1 | OK |
| `.vscode/extensions.json` | 1 | OK |
| `.vscode/settings.json` | 7 | OK |
| `AGENTS.md` | 116 | ARCH-07 |
| `CLAUDE.md` | 32 | OK |
| `README.md` | 317 | ARCH-23 |
| `REVIEW.md` | 26 | OK |
| `app.config.ts` | 34 | OK |
| `app.json` | 113 | OK |
| `commitlint.config.js` | 1 | OK |
| `docs/architecture.md` | 89 | ARCH-07 |
| `docs/client-state.md` | 304 | ARCH-05, ARCH-23 |
| `docs/components.md` | 271 | ARCH-07 |
| `docs/data-fetching.md` | 42 | OK |
| `docs/debt.md` | 16 | OK |
| `docs/design-system.md` | 457 | ARCH-23 |
| `docs/performance.md` | 161 | OK |
| `docs/writing-standard.md` | 63 | OK |
| `eas.json` | 40 | OK |
| `eslint.boundaries.js` | 92 | ARCH-02 |
| `eslint.config.js` | 49 | ARCH-02 |
| `jest.setup.ts` | 216 | OK |
| `metro.config.js` | 17 | OK |
| `package.json` | 122 | OK |
| `plugins/with-android-cmake-dir.js` | 53 | OK |
| `plugins/with-android-text-bounds.js` | 22 | OK |
| `pnpm-lock.yaml` | 13840 | OK |
| `pnpm-workspace.yaml` | 29 | OK |
| `scripts/android-text-bounds.test.ts` | 17 | ARCH-17 |
| `scripts/app-config.test.ts` | 59 | ARCH-17 |
| `scripts/app-identity.js` | 24 | OK |
| `scripts/app-identity.test.ts` | 67 | ARCH-17 |
| `scripts/auth-index.test.tsx` | 65 | ARCH-17 |
| `scripts/boundaries.test.ts` | 141 | ARCH-02, ARCH-17 |
| `scripts/brand-icons.py` | 46 | OK |
| `scripts/config-guard.test.ts` | 145 | ARCH-17 |
| `scripts/contrast-report.js` | 151 | OK |
| `scripts/contrast.test.ts` | 57 | ARCH-17 |
| `scripts/design-guard.test.ts` | 275 | ARCH-17 |
| `scripts/docs-links.test.ts` | 468 | ARCH-17 |
| `scripts/guard-utils.ts` | 48 | ARCH-17 |
| `scripts/loading-guard.test.ts` | 19 | ARCH-17 |
| `scripts/uniwind-guard.test.ts` | 185 | ARCH-17 |
| `src/app/(app)/(tabs)/_layout.ios.tsx` | 39 | ARCH-26 |
| `src/app/(app)/(tabs)/_layout.tsx` | 19 | OK |
| `src/app/(app)/(tabs)/devices.tsx` | 5 | ARCH-09 |
| `src/app/(app)/(tabs)/index.tsx` | 5 | ARCH-09 |
| `src/app/(app)/(tabs)/money.tsx` | 5 | ARCH-09 |
| `src/app/(app)/(tabs)/stats.tsx` | 5 | ARCH-09 |
| `src/app/(app)/(tabs)/wappi.tsx` | 5 | ARCH-09 |
| `src/app/(app)/_layout.tsx` | 31 | ARCH-10 |
| `src/app/(app)/activity.tsx` | 5 | ARCH-09 |
| `src/app/(app)/alerts.tsx` | 1 | ARCH-09 |
| `src/app/(app)/devices/[id]/index.tsx` | 9 | ARCH-19 |
| `src/app/(app)/devices/[id]/runs.tsx` | 9 | ARCH-19 |
| `src/app/(app)/money/bills.tsx` | 1 | ARCH-09 |
| `src/app/(app)/money/forecast.tsx` | 1 | ARCH-09 |
| `src/app/(app)/notifications.tsx` | 12 | OK |
| `src/app/(app)/plan.tsx` | 3 | ARCH-09 |
| `src/app/(app)/plan/[id].tsx` | 8 | ARCH-19 |
| `src/app/(app)/plan/history.tsx` | 3 | ARCH-09 |
| `src/app/(app)/plan/new.tsx` | 8 | OK |
| `src/app/(app)/settings/account.tsx` | 1 | ARCH-09 |
| `src/app/(app)/settings/home.tsx` | 1 | ARCH-09 |
| `src/app/(app)/settings/index.tsx` | 1 | ARCH-09 |
| `src/app/(app)/settings/notifications.tsx` | 1 | ARCH-09 |
| `src/app/(app)/settings/privacy.tsx` | 1 | ARCH-09 |
| `src/app/(app)/settings/sessions.tsx` | 1 | ARCH-09 |
| `src/app/(app)/stats/peers.tsx` | 5 | ARCH-09 |
| `src/app/(app)/stats/rooms.tsx` | 5 | ARCH-09 |
| `src/app/(app)/stats/standby.tsx` | 5 | ARCH-09 |
| `src/app/(app)/stats/usage.tsx` | 5 | ARCH-09 |
| `src/app/(app)/wappi/voice.tsx` | 3 | ARCH-09 |
| `src/app/(auth)/_layout.tsx` | 12 | OK |
| `src/app/(auth)/forgot-password.tsx` | 1 | OK |
| `src/app/(auth)/index.tsx` | 3 | OK |
| `src/app/(auth)/sign-in.tsx` | 1 | OK |
| `src/app/+native-intent.tsx` | 5 | OK |
| `src/app/+not-found.tsx` | 5 | OK |
| `src/app/_layout.tsx` | 66 | ARCH-21 |
| `src/components/action-icons.tsx` | 53 | ARCH-11 |
| `src/components/avatar.test.tsx` | 30 | ARCH-11 |
| `src/components/avatar.tsx` | 73 | ARCH-11, ARCH-14 |
| `src/components/banner.test.tsx` | 55 | ARCH-11 |
| `src/components/banner.tsx` | 89 | ARCH-11 |
| `src/components/bar-chart.test.tsx` | 103 | ARCH-11 |
| `src/components/bar-chart.tsx` | 104 | ARCH-11 |
| `src/components/choice.test.tsx` | 60 | ARCH-11 |
| `src/components/choice.tsx` | 88 | ARCH-11 |
| `src/components/confirm-dialog.test.tsx` | 90 | ARCH-11 |
| `src/components/confirm-dialog.tsx` | 71 | ARCH-11 |
| `src/components/detail-header.test.tsx` | 47 | ARCH-11 |
| `src/components/detail-header.tsx` | 43 | ARCH-11 |
| `src/components/device-icon.test.tsx` | 66 | ARCH-11 |
| `src/components/device-icon.tsx` | 105 | ARCH-11, ARCH-14 |
| `src/components/eyebrow-card.test.tsx` | 18 | ARCH-11 |
| `src/components/eyebrow-card.tsx` | 36 | ARCH-11 |
| `src/components/floating-tab-bar.test.tsx` | 98 | ARCH-11 |
| `src/components/floating-tab-bar.tsx` | 118 | ARCH-11, ARCH-14, ARCH-26 |
| `src/components/form-field.test.tsx` | 49 | ARCH-11 |
| `src/components/form-field.tsx` | 51 | ARCH-11 |
| `src/components/headline.test.tsx` | 14 | ARCH-11 |
| `src/components/headline.tsx` | 22 | ARCH-11 |
| `src/components/line-chart.test.tsx` | 164 | ARCH-11 |
| `src/components/line-chart.tsx` | 333 | ARCH-11, ARCH-14 |
| `src/components/list-group.test.tsx` | 136 | ARCH-11 |
| `src/components/list-group.tsx` | 224 | ARCH-11 |
| `src/components/radio-row.test.tsx` | 58 | ARCH-11 |
| `src/components/radio-row.tsx` | 54 | ARCH-11 |
| `src/components/round-icon-button.test.tsx` | 27 | ARCH-11 |
| `src/components/round-icon-button.tsx` | 22 | ARCH-11 |
| `src/components/screen-header.test.tsx` | 40 | ARCH-11 |
| `src/components/screen-header.tsx` | 33 | ARCH-11 |
| `src/components/section-label.tsx` | 14 | ARCH-11 |
| `src/components/segmented-control.test.tsx` | 21 | ARCH-11 |
| `src/components/segmented-control.tsx` | 44 | ARCH-11 |
| `src/components/sheet-header.test.tsx` | 49 | ARCH-11 |
| `src/components/sheet-header.tsx` | 59 | ARCH-11 |
| `src/components/snackbar.test.tsx` | 56 | ARCH-11 |
| `src/components/snackbar.tsx` | 48 | ARCH-11 |
| `src/components/spacing.ts` | 4 | ARCH-11 |
| `src/components/stack-bar.test.tsx` | 20 | ARCH-11 |
| `src/components/stack-bar.tsx` | 105 | ARCH-11 |
| `src/components/states/empty-state.tsx` | 41 | OK |
| `src/components/states/error-state.tsx` | 43 | OK |
| `src/components/states/offline-state.tsx` | 18 | OK |
| `src/components/states/preview-state.tsx` | 56 | OK |
| `src/components/states/skeleton.tsx` | 47 | OK |
| `src/components/states/state-style.ts` | 8 | OK |
| `src/components/states/states.test.tsx` | 151 | OK |
| `src/components/switch-row.test.tsx` | 50 | ARCH-11 |
| `src/components/switch-row.tsx` | 54 | ARCH-11 |
| `src/env.test.ts` | 37 | OK |
| `src/env.ts` | 33 | OK |
| `src/features/alerts/api.test.ts` | 113 | OK |
| `src/features/alerts/api.ts` | 120 | OK |
| `src/features/alerts/components/alert-feedback.tsx` | 53 | OK |
| `src/features/alerts/components/alert-sheet.test.tsx` | 51 | OK |
| `src/features/alerts/components/alert-sheet.tsx` | 146 | ARCH-13 |
| `src/features/alerts/components/device-anomaly-alerts.tsx` | 73 | OK |
| `src/features/alerts/components/number-stepper.tsx` | 46 | ARCH-13 |
| `src/features/alerts/device-event.test.ts` | 55 | ARCH-17 |
| `src/features/alerts/hooks/use-alert-mutations.ts` | 56 | OK |
| `src/features/alerts/presentation.test.ts` | 162 | OK |
| `src/features/alerts/presentation.ts` | 176 | ARCH-14 |
| `src/features/alerts/queries.ts` | 52 | OK |
| `src/features/alerts/recent.test.ts` | 42 | ARCH-17 |
| `src/features/alerts/schemas.ts` | 145 | OK |
| `src/features/alerts/sources.test.ts` | 96 | OK |
| `src/features/alerts/sources.ts` | 120 | OK |
| `src/features/alerts/templates.test.ts` | 161 | OK |
| `src/features/alerts/templates.ts` | 145 | ARCH-14 |
| `src/features/alerts/watch-input.test.ts` | 18 | ARCH-17 |
| `src/features/auth/auth-error.test.ts` | 50 | OK |
| `src/features/auth/auth-error.ts` | 20 | OK |
| `src/features/auth/guest.test.ts` | 11 | OK |
| `src/features/auth/guest.ts` | 5 | OK |
| `src/features/auth/hooks/auth-mutations.test.tsx` | 93 | ARCH-17 |
| `src/features/auth/hooks/use-account-action.test.tsx` | 48 | OK |
| `src/features/auth/hooks/use-account-action.ts` | 24 | OK |
| `src/features/auth/hooks/use-forgot-password.test.tsx` | 49 | OK |
| `src/features/auth/hooks/use-forgot-password.ts` | 18 | ARCH-04 |
| `src/features/auth/hooks/use-reauthenticate.test.tsx` | 52 | OK |
| `src/features/auth/hooks/use-reauthenticate.ts` | 18 | OK |
| `src/features/auth/hooks/use-sign-in-guest.test.tsx` | 57 | OK |
| `src/features/auth/hooks/use-sign-in-guest.ts` | 18 | OK |
| `src/features/auth/hooks/use-sign-in.ts` | 26 | OK |
| `src/features/auth/hooks/use-sign-out.ts` | 7 | OK |
| `src/features/billing/api.test.ts` | 314 | OK |
| `src/features/billing/api.ts` | 95 | OK |
| `src/features/billing/components/range-bar.test.tsx` | 64 | OK |
| `src/features/billing/components/range-bar.tsx` | 55 | OK |
| `src/features/billing/components/tier-ladder.test.tsx` | 56 | OK |
| `src/features/billing/components/tier-ladder.tsx` | 162 | OK |
| `src/features/billing/forecast.test.ts` | 349 | OK |
| `src/features/billing/forecast.ts` | 276 | ARCH-14, ARCH-25 |
| `src/features/billing/hooks/use-billing-day.test.tsx` | 57 | OK |
| `src/features/billing/hooks/use-billing-day.ts` | 50 | ARCH-14 |
| `src/features/billing/queries.ts` | 36 | ARCH-26 |
| `src/features/billing/schemas.ts` | 415 | OK |
| `src/features/copilot/active-thread.test.ts` | 27 | ARCH-05 |
| `src/features/copilot/active-thread.ts` | 76 | ARCH-05 |
| `src/features/copilot/api.test.ts` | 25 | OK |
| `src/features/copilot/api.ts` | 128 | OK |
| `src/features/copilot/audio.test.ts` | 41 | OK |
| `src/features/copilot/audio.ts` | 164 | OK |
| `src/features/copilot/chart.test.ts` | 65 | OK |
| `src/features/copilot/chart.ts` | 111 | OK |
| `src/features/copilot/components/recording-bar.tsx` | 44 | OK |
| `src/features/copilot/components/streaming-text.tsx` | 74 | OK |
| `src/features/copilot/components/voice-icon.tsx` | 33 | ARCH-14 |
| `src/features/copilot/components/voice-mode.tsx` | 88 | OK |
| `src/features/copilot/components/wappi-avatar.test.tsx` | 65 | ARCH-13 |
| `src/features/copilot/components/wappi-avatar.tsx` | 193 | ARCH-13 |
| `src/features/copilot/components/wappi-skia.tsx` | 112 | ARCH-13 |
| `src/features/copilot/components/widget-charts.tsx` | 169 | ARCH-14 |
| `src/features/copilot/components/widget-view.test.tsx` | 347 | OK |
| `src/features/copilot/components/widget-view.tsx` | 307 | OK |
| `src/features/copilot/history.test.ts` | 33 | OK |
| `src/features/copilot/history.ts` | 36 | ARCH-14 |
| `src/features/copilot/hooks/use-chat.test.tsx` | 48 | OK |
| `src/features/copilot/hooks/use-chat.ts` | 217 | OK |
| `src/features/copilot/hooks/use-conversation-actions.test.tsx` | 37 | OK |
| `src/features/copilot/hooks/use-conversation-actions.ts` | 90 | OK |
| `src/features/copilot/hooks/use-voice-task.test.ts` | 111 | OK |
| `src/features/copilot/hooks/use-voice-task.ts` | 65 | OK |
| `src/features/copilot/live-answer.test.ts` | 35 | OK |
| `src/features/copilot/live-answer.ts` | 36 | OK |
| `src/features/copilot/live-speech.test.ts` | 117 | OK |
| `src/features/copilot/live-speech.ts` | 98 | ARCH-25 |
| `src/features/copilot/moods.test.ts` | 21 | OK |
| `src/features/copilot/moods.ts` | 58 | ARCH-13 |
| `src/features/copilot/privacy.test.ts` | 31 | OK |
| `src/features/copilot/privacy.ts` | 73 | OK |
| `src/features/copilot/queries.ts` | 21 | OK |
| `src/features/copilot/replies.ts` | 1 | OK |
| `src/features/copilot/schemas.ts` | 241 | OK |
| `src/features/copilot/stream.test.ts` | 137 | OK |
| `src/features/copilot/stream.ts` | 63 | OK |
| `src/features/copilot/text.test.ts` | 20 | OK |
| `src/features/copilot/text.ts` | 45 | OK |
| `src/features/copilot/voice-errors.ts` | 32 | OK |
| `src/features/copilot/wappi.avatar.json` | 53 | ARCH-13 |
| `src/features/copilot/widget-links.ts` | 28 | OK |
| `src/features/devices/api.test.ts` | 117 | OK |
| `src/features/devices/api.ts` | 28 | ARCH-06 |
| `src/features/devices/components/device-forecast-card.tsx` | 273 | ARCH-14 |
| `src/features/devices/components/device-not-found.tsx` | 30 | OK |
| `src/features/devices/components/device-tip-card.tsx` | 98 | OK |
| `src/features/devices/fixtures.ts` | 101 | ARCH-25 |
| `src/features/devices/forecast-math.test.ts` | 122 | OK |
| `src/features/devices/forecast-math.ts` | 88 | OK |
| `src/features/devices/power-runs.test.ts` | 81 | OK |
| `src/features/devices/power-runs.ts` | 70 | ARCH-14 |
| `src/features/devices/pricing.test.ts` | 130 | OK |
| `src/features/devices/pricing.ts` | 86 | ARCH-14 |
| `src/features/devices/queries.ts` | 20 | OK |
| `src/features/devices/schemas.ts` | 196 | OK |
| `src/features/energy/activity.test.ts` | 25 | OK |
| `src/features/energy/activity.ts` | 24 | ARCH-14 |
| `src/features/energy/api.test.ts` | 68 | OK |
| `src/features/energy/api.ts` | 48 | ARCH-06, ARCH-14 |
| `src/features/energy/queries.ts` | 23 | OK |
| `src/features/energy/schemas.ts` | 33 | ARCH-06 |
| `src/features/energy/usual.test.ts` | 27 | OK |
| `src/features/energy/usual.ts` | 20 | OK |
| `src/features/household/api.test.ts` | 104 | OK |
| `src/features/household/api.ts` | 106 | ARCH-03, ARCH-06 |
| `src/features/household/fixtures.ts` | 14 | OK |
| `src/features/household/home-loading.ts` | 5 | OK |
| `src/features/household/hooks/household-mutations.test.tsx` | 126 | ARCH-17 |
| `src/features/household/hooks/use-accept-invite.ts` | 33 | OK |
| `src/features/household/hooks/use-home-error.ts` | 31 | OK |
| `src/features/household/hooks/use-household-actions.test.tsx` | 162 | OK |
| `src/features/household/hooks/use-household-actions.ts` | 55 | OK |
| `src/features/household/hooks/use-set-active-home.ts` | 14 | OK |
| `src/features/household/hooks/use-view-demo-home.ts` | 19 | OK |
| `src/features/household/members.test.ts` | 21 | OK |
| `src/features/household/members.ts` | 10 | OK |
| `src/features/household/queries.test.ts` | 24 | OK |
| `src/features/household/queries.ts` | 57 | OK |
| `src/features/household/schemas.ts` | 109 | OK |
| `src/features/notifications/api.test.ts` | 64 | OK |
| `src/features/notifications/api.ts` | 39 | OK |
| `src/features/notifications/hooks/use-inbox-mutations.test.tsx` | 100 | OK |
| `src/features/notifications/hooks/use-inbox-mutations.ts` | 61 | OK |
| `src/features/notifications/hooks/use-push-permission.test.tsx` | 100 | OK |
| `src/features/notifications/hooks/use-push-permission.ts` | 51 | OK |
| `src/features/notifications/hooks/use-update-notification-preference.test.tsx` | 148 | OK |
| `src/features/notifications/hooks/use-update-notification-preference.ts` | 37 | OK |
| `src/features/notifications/inbox.test.ts` | 86 | OK |
| `src/features/notifications/inbox.ts` | 69 | ARCH-14 |
| `src/features/notifications/push-inbox.test.ts` | 175 | OK |
| `src/features/notifications/push-inbox.ts` | 105 | OK |
| `src/features/notifications/queries.ts` | 21 | OK |
| `src/features/notifications/schemas.ts` | 29 | OK |
| `src/features/plan/api.test.ts` | 92 | OK |
| `src/features/plan/api.ts` | 81 | OK |
| `src/features/plan/components/plan-action-pick.tsx` | 56 | OK |
| `src/features/plan/hooks/use-plan-mutations.ts` | 35 | OK |
| `src/features/plan/math.test.ts` | 343 | OK |
| `src/features/plan/math.ts` | 209 | ARCH-14 |
| `src/features/plan/presentation.test.ts` | 48 | OK |
| `src/features/plan/presentation.ts` | 46 | ARCH-14 |
| `src/features/plan/queries.ts` | 35 | OK |
| `src/features/plan/schemas.ts` | 91 | OK |
| `src/features/privacy/api.ts` | 61 | ARCH-06 |
| `src/features/privacy/export.test.ts` | 136 | OK |
| `src/features/privacy/export.ts` | 49 | ARCH-04, ARCH-06 |
| `src/features/privacy/hooks/use-privacy-actions.ts` | 53 | OK |
| `src/features/privacy/privacy-error.test.ts` | 23 | OK |
| `src/features/privacy/privacy-error.ts` | 18 | OK |
| `src/features/privacy/queries.ts` | 37 | OK |
| `src/features/privacy/schemas.ts` | 103 | OK |
| `src/features/profile/api.test.ts` | 149 | OK |
| `src/features/profile/api.ts` | 108 | OK |
| `src/features/profile/delete-account-error.test.ts` | 26 | OK |
| `src/features/profile/delete-account-error.ts` | 17 | OK |
| `src/features/profile/hooks/use-account-mutations.test.tsx` | 167 | OK |
| `src/features/profile/hooks/use-account-mutations.ts` | 119 | OK |
| `src/features/profile/hooks/use-account.ts` | 7 | OK |
| `src/features/profile/hooks/use-delete-account.test.tsx` | 53 | OK |
| `src/features/profile/hooks/use-delete-account.ts` | 15 | OK |
| `src/features/profile/hooks/use-me.ts` | 5 | OK |
| `src/features/profile/hooks/use-my-picture.ts` | 19 | OK |
| `src/features/profile/queries.ts` | 28 | OK |
| `src/features/profile/schemas.ts` | 62 | OK |
| `src/features/profile/step-up-error.test.ts` | 78 | OK |
| `src/features/profile/step-up-error.ts` | 47 | OK |
| `src/features/stats/api.test.ts` | 238 | ARCH-06 |
| `src/features/stats/api.ts` | 167 | ARCH-03, ARCH-06 |
| `src/features/stats/cohort.test.ts` | 47 | ARCH-06 |
| `src/features/stats/cohort.ts` | 53 | ARCH-06 |
| `src/features/stats/days.test.ts` | 160 | ARCH-06 |
| `src/features/stats/days.ts` | 193 | ARCH-06, ARCH-14 |
| `src/features/stats/expected.test.ts` | 50 | ARCH-06 |
| `src/features/stats/expected.ts` | 70 | ARCH-06 |
| `src/features/stats/queries.ts` | 52 | ARCH-06 |
| `src/features/stats/rooms.test.ts` | 77 | ARCH-06 |
| `src/features/stats/rooms.ts` | 99 | ARCH-06 |
| `src/features/stats/schemas.ts` | 84 | ARCH-06 |
| `src/features/weather/api.test.ts` | 39 | OK |
| `src/features/weather/api.ts` | 21 | OK |
| `src/features/weather/mood.test.ts` | 16 | OK |
| `src/features/weather/mood.ts` | 12 | OK |
| `src/features/weather/queries.ts` | 12 | OK |
| `src/features/weather/schemas.ts` | 32 | OK |
| `src/global.css` | 137 | OK |
| `src/hooks/use-app-state-focus.test.ts` | 23 | OK |
| `src/hooks/use-app-state-focus.ts` | 12 | OK |
| `src/hooks/use-keyboard-visible.ts` | 16 | OK |
| `src/hooks/use-nav-theme.ts` | 33 | ARCH-14 |
| `src/hooks/use-pull-refresh.test.ts` | 175 | OK |
| `src/hooks/use-pull-refresh.ts` | 93 | OK |
| `src/hooks/use-screen-focused.ts` | 14 | OK |
| `src/hooks/use-session-gate.test.ts` | 99 | OK |
| `src/hooks/use-session-gate.ts` | 43 | OK |
| `src/hooks/use-tab-bar-inset.test.ts` | 28 | OK |
| `src/hooks/use-tab-bar-inset.ts` | 19 | OK |
| `src/hooks/use-tab-bar-theme.ts` | 22 | ARCH-14 |
| `src/i18n/areas.test.ts` | 47 | OK |
| `src/i18n/index.test.ts` | 27 | OK |
| `src/i18n/index.ts` | 106 | ARCH-22 |
| `src/i18n/locales.test.ts` | 11 | OK |
| `src/i18n/locales/areas/account.en.json` | 142 | OK |
| `src/i18n/locales/areas/account.vi.json` | 142 | OK |
| `src/i18n/locales/areas/alerts.en.json` | 245 | OK |
| `src/i18n/locales/areas/alerts.vi.json` | 245 | OK |
| `src/i18n/locales/areas/auth.en.json` | 43 | OK |
| `src/i18n/locales/areas/auth.vi.json` | 43 | OK |
| `src/i18n/locales/areas/devices.en.json` | 142 | OK |
| `src/i18n/locales/areas/devices.vi.json` | 142 | OK |
| `src/i18n/locales/areas/home.en.json` | 81 | OK |
| `src/i18n/locales/areas/home.vi.json` | 81 | OK |
| `src/i18n/locales/areas/money.en.json` | 130 | OK |
| `src/i18n/locales/areas/money.vi.json` | 130 | OK |
| `src/i18n/locales/areas/noHome.en.json` | 22 | ARCH-20 |
| `src/i18n/locales/areas/noHome.vi.json` | 22 | ARCH-20 |
| `src/i18n/locales/areas/notifications.en.json` | 63 | OK |
| `src/i18n/locales/areas/notifications.vi.json` | 63 | OK |
| `src/i18n/locales/areas/now.en.json` | 42 | OK |
| `src/i18n/locales/areas/now.vi.json` | 42 | OK |
| `src/i18n/locales/areas/plan.en.json` | 85 | OK |
| `src/i18n/locales/areas/plan.vi.json` | 85 | OK |
| `src/i18n/locales/areas/privacy.en.json` | 75 | OK |
| `src/i18n/locales/areas/privacy.vi.json` | 75 | OK |
| `src/i18n/locales/areas/settings.en.json` | 33 | OK |
| `src/i18n/locales/areas/settings.vi.json` | 33 | OK |
| `src/i18n/locales/areas/stats.en.json` | 118 | OK |
| `src/i18n/locales/areas/stats.vi.json` | 118 | OK |
| `src/i18n/locales/areas/wappi.en.json` | 260 | OK |
| `src/i18n/locales/areas/wappi.vi.json` | 260 | OK |
| `src/i18n/locales/en.json` | 37 | OK |
| `src/i18n/locales/vi.json` | 37 | OK |
| `src/lib/auth-client.test.ts` | 189 | ARCH-12 |
| `src/lib/auth-client.ts` | 132 | ARCH-12 |
| `src/lib/auth-redirect.test.ts` | 27 | ARCH-12 |
| `src/lib/auth-redirect.ts` | 9 | ARCH-12 |
| `src/lib/auth-service.test.ts` | 565 | ARCH-12 |
| `src/lib/auth-service.ts` | 395 | ARCH-12 |
| `src/lib/auth-token.test.ts` | 144 | ARCH-12 |
| `src/lib/auth-token.ts` | 77 | ARCH-12 |
| `src/lib/errors.test.ts` | 62 | OK |
| `src/lib/errors.ts` | 78 | OK |
| `src/lib/format.test.ts` | 55 | OK |
| `src/lib/format.ts` | 62 | OK |
| `src/lib/http.test.ts` | 835 | OK |
| `src/lib/http.ts` | 273 | OK |
| `src/lib/initials.test.ts` | 18 | OK |
| `src/lib/initials.ts` | 11 | OK |
| `src/lib/legacy-auth-storage.test.ts` | 62 | ARCH-12 |
| `src/lib/legacy-auth-storage.ts` | 40 | ARCH-12 |
| `src/lib/nav-theme.test.ts` | 68 | OK |
| `src/lib/nav-theme.ts` | 51 | OK |
| `src/lib/online-manager.test.ts` | 84 | OK |
| `src/lib/online-manager.ts` | 29 | OK |
| `src/lib/pkce.test.ts` | 28 | ARCH-12 |
| `src/lib/pkce.ts` | 22 | ARCH-12, ARCH-24 |
| `src/lib/pricing.test.ts` | 21 | OK |
| `src/lib/pricing.ts` | 37 | OK |
| `src/lib/push-device.test.ts` | 405 | OK |
| `src/lib/push-device.ts` | 212 | ARCH-14 |
| `src/lib/query-client.test.ts` | 26 | OK |
| `src/lib/query-client.ts` | 17 | OK |
| `src/lib/session.test.ts` | 688 | ARCH-12 |
| `src/lib/session.ts` | 177 | ARCH-04, ARCH-05, ARCH-12, ARCH-22 |
| `src/lib/share-geometry.test.ts` | 40 | ARCH-12 |
| `src/lib/share-geometry.ts` | 27 | ARCH-12 |
| `src/lib/sse.test.ts` | 117 | OK |
| `src/lib/sse.ts` | 48 | OK |
| `src/lib/storage.test.ts` | 10 | OK |
| `src/lib/storage.ts` | 12 | OK |
| `src/lib/tab-bar-theme.test.ts` | 26 | OK |
| `src/lib/tab-bar-theme.ts` | 41 | OK |
| `src/lib/token-picture.test.ts` | 17 | ARCH-12 |
| `src/lib/token-picture.ts` | 10 | ARCH-12 |
| `src/screens/activity/activity.test.tsx` | 56 | OK |
| `src/screens/activity/index.tsx` | 132 | ARCH-01, ARCH-08, ARCH-15 |
| `src/screens/alerts/add-watch-sheet.tsx` | 426 | ARCH-01, ARCH-08, ARCH-15, ARCH-16 |
| `src/screens/alerts/alerts.test.tsx` | 342 | OK |
| `src/screens/alerts/device-alert-options.tsx` | 98 | ARCH-01, ARCH-08 |
| `src/screens/alerts/index.tsx` | 429 | ARCH-08, ARCH-15, ARCH-16, ARCH-19 |
| `src/screens/alerts/watch-details-sheet.tsx` | 114 | ARCH-08 |
| `src/screens/app-header/app-header.test.tsx` | 197 | OK |
| `src/screens/app-header/index.tsx` | 98 | ARCH-01, ARCH-08 |
| `src/screens/app-header/push-notifications.test.tsx` | 192 | OK |
| `src/screens/app-header/push-notifications.tsx` | 134 | ARCH-03 |
| `src/screens/app-header/use-notification-account.ts` | 17 | ARCH-01 |
| `src/screens/auth/demo-homes-sheet.test.tsx` | 88 | OK |
| `src/screens/auth/demo-homes-sheet.tsx` | 145 | ARCH-01, ARCH-08, ARCH-14, ARCH-15 |
| `src/screens/auth/forgot-password.test.tsx` | 89 | OK |
| `src/screens/auth/forgot-password.tsx` | 102 | ARCH-08 |
| `src/screens/auth/google-mark.tsx` | 16 | ARCH-08, ARCH-14, ARCH-26 |
| `src/screens/auth/sign-in.test.tsx` | 212 | OK |
| `src/screens/auth/sign-in.tsx` | 260 | ARCH-08, ARCH-14 |
| `src/screens/devices/detail.tsx` | 541 | ARCH-01, ARCH-08, ARCH-15, ARCH-16, ARCH-21 |
| `src/screens/devices/device-list.tsx` | 100 | ARCH-08 |
| `src/screens/devices/devices.test.tsx` | 581 | OK |
| `src/screens/devices/index.tsx` | 163 | ARCH-01, ARCH-08, ARCH-15 |
| `src/screens/devices/runs.tsx` | 262 | ARCH-08, ARCH-15 |
| `src/screens/devices/sample.ts` | 60 | OK |
| `src/screens/money/bills.test.tsx` | 110 | OK |
| `src/screens/money/bills.tsx` | 94 | ARCH-08, ARCH-15 |
| `src/screens/money/device-forecast-sheet.tsx` | 229 | ARCH-08, ARCH-14 |
| `src/screens/money/forecast-summary.tsx` | 278 | ARCH-08, ARCH-14 |
| `src/screens/money/forecast.test.tsx` | 301 | OK |
| `src/screens/money/forecast.tsx` | 352 | ARCH-08, ARCH-15 |
| `src/screens/money/format-helpers.ts` | 47 | ARCH-14 |
| `src/screens/money/how-forecast-sheet.tsx` | 163 | ARCH-08 |
| `src/screens/money/index.tsx` | 498 | ARCH-01, ARCH-08, ARCH-15, ARCH-16 |
| `src/screens/money/money.test.tsx` | 283 | OK |
| `src/screens/money/past-bills-view.tsx` | 217 | ARCH-08 |
| `src/screens/money/sample.ts` | 108 | OK |
| `src/screens/no-home/index.tsx` | 118 | ARCH-01, ARCH-08 |
| `src/screens/no-home/invite-form.tsx` | 84 | ARCH-01, ARCH-08 |
| `src/screens/no-home/no-home.test.tsx` | 141 | OK |
| `src/screens/not-found/index.tsx` | 22 | ARCH-08 |
| `src/screens/not-found/not-found.test.tsx` | 19 | OK |
| `src/screens/notifications/index.tsx` | 350 | ARCH-01, ARCH-08, ARCH-15 |
| `src/screens/notifications/notifications.test.tsx` | 295 | OK |
| `src/screens/now/activity-list.tsx` | 140 | ARCH-01, ARCH-08, ARCH-21 |
| `src/screens/now/device-mix-data.test.ts` | 12 | OK |
| `src/screens/now/device-mix-data.ts` | 31 | OK |
| `src/screens/now/device-mix.test.tsx` | 25 | OK |
| `src/screens/now/device-mix.tsx` | 143 | ARCH-08 |
| `src/screens/now/index.tsx` | 263 | ARCH-01, ARCH-08, ARCH-15 |
| `src/screens/now/now.test.tsx` | 446 | OK |
| `src/screens/now/plan-card.tsx` | 67 | ARCH-08 |
| `src/screens/now/use-prefetch-tabs.test.tsx` | 41 | OK |
| `src/screens/now/use-prefetch-tabs.ts` | 26 | ARCH-06 |
| `src/screens/now/weather-pill.tsx` | 139 | ARCH-08, ARCH-14 |
| `src/screens/plan/history.tsx` | 214 | ARCH-08, ARCH-15 |
| `src/screens/plan/index.tsx` | 160 | ARCH-08, ARCH-15 |
| `src/screens/plan/new.tsx` | 517 | ARCH-08, ARCH-15, ARCH-16 |
| `src/screens/plan/plan-flow.test.tsx` | 276 | OK |
| `src/screens/plan/plan-page.tsx` | 61 | ARCH-08, ARCH-15 |
| `src/screens/plan/plan-progress.tsx` | 331 | ARCH-08 |
| `src/screens/plan/sample.ts` | 104 | OK |
| `src/screens/route-error/index.tsx` | 7 | ARCH-08 |
| `src/screens/route-error/route-error.test.tsx` | 17 | OK |
| `src/screens/settings/about.tsx` | 51 | ARCH-08 |
| `src/screens/settings/account.test.tsx` | 497 | OK |
| `src/screens/settings/account.tsx` | 544 | ARCH-08, ARCH-15, ARCH-16 |
| `src/screens/settings/appearance.tsx` | 73 | ARCH-08 |
| `src/screens/settings/email-sheet.test.tsx` | 123 | OK |
| `src/screens/settings/email-sheet.tsx` | 226 | ARCH-08 |
| `src/screens/settings/home-edit-sheet.test.tsx` | 135 | OK |
| `src/screens/settings/home-edit-sheet.tsx` | 261 | ARCH-03, ARCH-08 |
| `src/screens/settings/home.test.tsx` | 368 | OK |
| `src/screens/settings/home.tsx` | 538 | ARCH-01, ARCH-08, ARCH-15, ARCH-16 |
| `src/screens/settings/index.tsx` | 240 | ARCH-08, ARCH-15 |
| `src/screens/settings/name-sheet.tsx` | 99 | ARCH-08 |
| `src/screens/settings/notifications.test.tsx` | 318 | OK |
| `src/screens/settings/notifications.tsx` | 291 | ARCH-08, ARCH-15 |
| `src/screens/settings/password-sheet.test.tsx` | 109 | OK |
| `src/screens/settings/password-sheet.tsx` | 167 | ARCH-08 |
| `src/screens/settings/privacy-data.test.tsx` | 78 | OK |
| `src/screens/settings/privacy-data.tsx` | 143 | ARCH-08 |
| `src/screens/settings/privacy.test.tsx` | 358 | OK |
| `src/screens/settings/privacy.tsx` | 511 | ARCH-01, ARCH-08, ARCH-14, ARCH-16 |
| `src/screens/settings/sessions.test.tsx` | 145 | OK |
| `src/screens/settings/sessions.tsx` | 252 | ARCH-08, ARCH-14, ARCH-15 |
| `src/screens/settings/settings-icons.tsx` | 68 | ARCH-08, ARCH-14 |
| `src/screens/settings/settings-query-state.tsx` | 22 | ARCH-08, ARCH-15 |
| `src/screens/settings/settings.test.tsx` | 246 | OK |
| `src/screens/settings/step-up-sheet.tsx` | 177 | ARCH-08 |
| `src/screens/stats/index.tsx` | 460 | ARCH-01, ARCH-03, ARCH-08, ARCH-14, ARCH-15, ARCH-16 |
| `src/screens/stats/peer-scale.test.tsx` | 46 | OK |
| `src/screens/stats/peer-scale.tsx` | 112 | ARCH-08 |
| `src/screens/stats/peers.tsx` | 214 | ARCH-08, ARCH-15 |
| `src/screens/stats/rooms.test.tsx` | 90 | OK |
| `src/screens/stats/rooms.tsx` | 416 | ARCH-06, ARCH-08, ARCH-15, ARCH-16 |
| `src/screens/stats/sample.ts` | 169 | ARCH-03, ARCH-25 |
| `src/screens/stats/standby.tsx` | 226 | ARCH-08, ARCH-15 |
| `src/screens/stats/stats-icons.tsx` | 60 | ARCH-08, ARCH-14 |
| `src/screens/stats/stats.test.tsx` | 679 | OK |
| `src/screens/stats/usage.tsx` | 452 | ARCH-08, ARCH-14, ARCH-15, ARCH-16 |
| `src/screens/wappi/chat-thread.tsx` | 333 | ARCH-08 |
| `src/screens/wappi/composer.tsx` | 123 | ARCH-08 |
| `src/screens/wappi/consent-sheet.tsx` | 62 | ARCH-01, ARCH-08 |
| `src/screens/wappi/conversation-sheet.tsx` | 287 | ARCH-01, ARCH-08 |
| `src/screens/wappi/feedback-sheet.tsx` | 39 | ARCH-08 |
| `src/screens/wappi/index.tsx` | 50 | ARCH-08, ARCH-15 |
| `src/screens/wappi/jump-to-latest.tsx` | 39 | ARCH-08 |
| `src/screens/wappi/voice.test.tsx` | 269 | OK |
| `src/screens/wappi/voice.tsx` | 271 | ARCH-03, ARCH-08, ARCH-14, ARCH-15, ARCH-19 |
| `src/screens/wappi/wappi.test.tsx` | 488 | OK |
| `src/screens/wappi/workspace.tsx` | 819 | ARCH-03, ARCH-08, ARCH-14, ARCH-15, ARCH-16 |
| `src/skin/actionsheet.ts` | 85 | OK |
| `src/skin/badge.ts` | 43 | OK |
| `src/skin/button.ts` | 122 | OK |
| `src/skin/card.ts` | 14 | OK |
| `src/skin/divider.ts` | 11 | OK |
| `src/skin/heading.ts` | 36 | OK |
| `src/skin/icon.ts` | 15 | OK |
| `src/skin/input.ts` | 17 | OK |
| `src/skin/modal.ts` | 47 | OK |
| `src/skin/pressable.ts` | 5 | OK |
| `src/skin/progress.ts` | 28 | OK |
| `src/skin/skin.test.ts` | 220 | OK |
| `src/skin/switch.ts` | 16 | OK |
| `src/skin/text.ts` | 40 | OK |
| `src/stores/auth-store.test.ts` | 24 | OK |
| `src/stores/auth-store.ts` | 21 | ARCH-22 |
| `src/stores/preferences-store.test.ts` | 55 | OK |
| `src/stores/preferences-store.ts` | 35 | ARCH-22 |
| `src/stores/push-prompt-store.test.ts` | 21 | OK |
| `src/stores/push-prompt-store.ts` | 15 | OK |
| `src/stores/snackbar-store.test.ts` | 43 | OK |
| `src/stores/snackbar-store.ts` | 38 | OK |
| `tsconfig.json` | 12 | ARCH-26 |
