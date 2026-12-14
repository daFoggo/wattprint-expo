# Audit codebase (chỉ đọc): `screens/{settings,auth,no-home,app-header,notifications,not-found,route-error}` & routes tương ứng

- **Ngày audit:** 2026-12-15
- **Repo:** `wattprint-expo`
- **Phạm vi:** 62 file (15 file route/layout trong `src/app/` + 47 file trong `src/screens/{settings,auth,no-home,app-header,notifications,not-found,route-error}`). Đã bỏ qua `src/components/ui/**` (vendored) và file sinh tự động.
- **Chuẩn đối chiếu:** `wattprint-expo/AGENTS.md`, `docs/architecture.md`, `docs/components.md`, `docs/data-fetching.md`, `docs/client-state.md`, `docs/performance.md`, `eslint.boundaries.js`, `wattprint-nextjs/docs/project-structure.md`, và 4 skill (`expo-project-structure`, `vercel-composition-patterns`, `vercel-react-native-skills`, `vercel-react-best-practices`).

---

## 1. Tóm tắt đánh giá

Cảm nhận *"lướt qua đã thấy rất bẩn"* là **có cơ sở rõ ràng** khi đối chiếu code thật với chính tài liệu của `wattprint-expo` và chuẩn tổ chức của `wattprint-nextjs`:

- **Tổng phát hiện:** 26 vấn đề (**11 `MUST`**, **12 `SHOULD`**, **3 `MINOR`**).
- **3 nguyên nhân gốc gây cảm giác "bẩn":**
  1. **`src/screens/settings/` là bãi tập kết phẳng 26 file** trộn lẫn 4 feature (`profile`, `household`, `privacy`, `notifications`) cùng `about`/`appearance`, trong khi cả 5 feature `profile`, `household`, `privacy`, `notifications`, `auth` đều **không có `components/`**.
  2. **God screens 500+ dòng & cross-screen spaghetti:** 3 màn hình (`account.tsx` 544 dòng, `home.tsx` 538 dòng, `privacy.tsx` 511 dòng) ôm tới 9–13 `useState` cùng nhiều sheet/dialog nhúng trực tiếp; `eslint.boundaries.js` không cấm `screens/A` import `screens/B`, dẫn đến 4 cặp import ngang giữa các thư mục screen và việc nhét cả `AppHeader` lẫn `PushNotifications` runtime vào `src/screens/app-header/`.
  3. **Code lặp dày đặc và lệch chuẩn:** 14 khối boilerplate `Actionsheet` (lệch tên prop `open` vs `isOpen`, lệch padding), 6 nơi lặp logic xác định `user`/`guest`, lặp `withUniwind(SafeAreaView)` / `withUniwind(Image)`, lặp `useSyncExternalStore(onlineManager)`, lặp 8 kiểu bọc `DetailHeader` + `ScrollView` (3 màn hình quên `bottom` safe area inset).
- **Điểm làm tốt (đã kiểm chứng, không cần phá):** không có `forwardRef`, `useContext`, `console.*`, `TouchableOpacity`, hay lỗi crash `{falsy && <View />}` trong JSX; `src/app/_layout.tsx`, `+not-found.tsx`, `+native-intent.tsx`, `route-error` rất gọn; độ phủ test chức năng tốt.

---

## 2. So sánh chuẩn `wattprint-nextjs/docs/project-structure.md` — phần nào áp dụng cho Expo?

| Nguyên tắc ở Next.js (`docs/project-structure.md`) | Áp dụng cho Expo? | Thực trạng trong phạm vi audit |
| --- | --- | --- |
| **Feature-Domain UI đặt ở `features/<name>/components/`** (§3, §3.1) | **Có** (Expo `docs/architecture.md` cũng ghi y hệt) | **Vi phạm nặng:** 0/5 feature (`profile`, `household`, `privacy`, `notifications`, `auth`) có `components/`. Sheet/form bị đổ hết vào `src/screens/`. |
| **App-Wide Shell tách khỏi screens** (§3.1 `components/layout/`) | **Có** (tầng `src/shell/` hoặc `components/layout/` dùng slots) | **Vi phạm:** `AppHeader` và `PushNotifications` runtime bị nhét vào `src/screens/app-header/` để lách rule `components` không được import `features`. |
| **Ép boundary bằng ESLint, không tin thiện chí** (§1.5, §4) | **Có** | **Thiếu rule:** `eslint.boundaries.js` chặn cross-feature nhưng không chặn `screens/A -> screens/B`, tạo ra 4 cặp cross-screen import. |
| **Single Source of Truth `schemas.ts` & route-agnostic features** (§1.3, §3) | **Có** | **Vi phạm rải rác:** validation ngày/email/invite/home-patch và map mã lỗi nằm trực tiếp trong screen. |
| **Tránh boolean props, ưu tiên composition / explicit variants** (§3.2) | **Có** | **Vi phạm vừa:** `PasswordSheet` (3 boolean), `StepUpSheet` (`totp`), `RoundIconButton` (`bare`), `SnackbarHost` (`aboveTabBar`). |
| **RSC, `server-only`, Server Actions, `dal.ts`, bỏ `src/`, monorepo `packages/`** | **Không áp dụng** | Expo là client-only RN gọi FastAPI qua TanStack Query, có `src/` tách config root, single repo. |

---

## 3. Danh sách phát hiện chi tiết

### Nhóm A — Kiến trúc, ranh giới thư mục & routes

#### `ACC-ARCH-01`
- **Mức:** `MUST`
- **Vị trí:** `src/screens/settings/*` (26 file phẳng), `src/screens/auth/demo-homes-sheet.tsx:1-145`, `src/screens/no-home/invite-form.tsx:1-84`
- **Quy tắc bị vi phạm:** `docs/architecture.md` (Layout: `features/<name>/components/` cho UI domain, `screens/` cho bố cục cross-feature; quy ước đặt tên `*-screen.tsx`), `wattprint-nextjs/docs/project-structure.md` §3.1.
- **Vấn đề:** Không một feature nào trong 5 feature liên quan (`profile`, `household`, `privacy`, `notifications`, `auth`) có thư mục `components/`. Toàn bộ sheet/form thuần 1 feature bị đổ phẳng vào `src/screens/settings/` (26 file ngang hàng, lẫn lộn route screen, sheet con, icon, helper, test), còn `DemoHomesSheet` (100% chỉ dùng `features/household`) nằm lạc trong `src/screens/auth/`, `InviteForm` (100% chỉ dùng `features/household`) nằm lạc trong `src/screens/no-home/`.
- **Cách sửa cụ thể:**
  - Chuyển UI thuần 1 feature về đúng `src/features/<name>/components/`:
    - `src/screens/auth/demo-homes-sheet.tsx` (+ test) -> `src/features/household/components/demo-homes-sheet.tsx`
    - `src/screens/no-home/invite-form.tsx` -> `src/features/household/components/invite-form.tsx`
    - `src/screens/settings/home-edit-sheet.tsx` (+ test) -> `src/features/household/components/home-edit-sheet.tsx` (inject callback `onProvinceChanged?: () => void` từ screen để bỏ import chéo `@/features/weather/queries`)
    - `src/screens/settings/name-sheet.tsx` -> `src/features/profile/components/name-sheet.tsx`
    - `src/screens/settings/step-up-sheet.tsx` -> `src/features/profile/components/step-up-sheet.tsx` (inject `onReauthenticate: () => Promise<ActionStatus>` từ screen để bỏ import chéo `@/features/auth/hooks/use-reauthenticate`)
    - `src/screens/settings/email-sheet.tsx` (+ test) -> `src/features/profile/components/email-sheet.tsx`
    - `src/screens/settings/password-sheet.tsx` (+ test) -> `src/features/profile/components/password-sheet.tsx`
    - `src/screens/settings/privacy-data.tsx` (+ test) -> tách thành `src/features/privacy/components/outbound-data-sheet.tsx` và `src/features/privacy/components/retention-sheet.tsx`
  - Với `src/screens/settings/`, gom mỗi màn hình lớn thành thư mục con (`settings/account/`, `settings/home/`, `settings/privacy/`, `settings/notifications/`, `settings/sessions/`) và giữ `settings/index.tsx`, `settings/appearance-sheet.tsx`, `settings/about-sheet.tsx` cho hub Settings.

#### `ACC-ARCH-02`
- **Mức:** `MUST`
- **Vị trí:**
  - `src/screens/no-home/index.tsx:17` (`import { DemoHomesSheet } from '@/screens/auth/demo-homes-sheet'`)
  - `src/screens/settings/home.tsx:53` (`import { InviteForm } from '@/screens/no-home/invite-form'`)
  - `src/screens/settings/privacy.tsx:41` (`import { ConsentSheet } from '@/screens/wappi/consent-sheet'`)
  - `src/screens/notifications/index.tsx:42` (`import { useNotificationAccount } from '@/screens/app-header/use-notification-account'`)
- **Quy tắc bị vi phạm:** `docs/architecture.md` & `docs/components.md` §8 (thành phần dùng ở 2 nơi phải được trích xuất về `features/<name>/components/` hoặc `src/components/`, không import ngang giữa các screen), `wattprint-nextjs/docs/project-structure.md` §4 (ESLint boundary).
- **Vấn đề:** `eslint.boundaries.js` chỉ cấm `src/screens/**` import `@/app`, hoàn toàn bỏ sót việc cấm `src/screens/<A>` import `@/screens/<B>`. Hậu quả là 4 màn hình trong phạm vi phụ thuộc ngang nhau. Đáng chú ý, `src/screens/wappi/consent-sheet.tsx` thực chất chỉ gọi `useSetConsent` của `features/privacy` nhưng lại nằm trong `screens/wappi`.
- **Cách sửa cụ thể:**
  - Di chuyển `DemoHomesSheet`, `InviteForm` theo `ACC-ARCH-01`.
  - Di chuyển `src/screens/wappi/consent-sheet.tsx` -> `src/features/privacy/components/wappi-consent-sheet.tsx` (dùng `BottomSheet` chung thay vì phụ thuộc `./conversation-sheet` của `wappi`).
  - Thay `useNotificationAccount` bằng hook dùng chung ở `ACC-DUP-01`.
  - Bổ sung rule theo từng thư mục con của `src/screens/` trong `eslint.boundaries.js` (tương tự `listFeatures`) để cấm `src/screens/<A>` import `@/screens/<B>` (sau khi đưa `app-header` ra khỏi `src/screens/` ở `ACC-ARCH-03`; cần kiểm tra thêm 2 cross-screen import ngoài phạm vi ở `screens/activity` và `screens/devices` trước khi bật cứng).

#### `ACC-ARCH-03`
- **Mức:** `MUST`
- **Vị trí:**
  - `src/screens/app-header/index.tsx:1-98`
  - `src/screens/app-header/push-notifications.tsx:1-134`
  - `src/screens/app-header/use-notification-account.ts:1-17`
  - `src/app/(app)/_layout.tsx:6,27`
- **Quy tắc bị vi phạm:** `docs/architecture.md` (`screens/` chứa screen bodies), `wattprint-nextjs/docs/project-structure.md` §3.1 (App-Wide Shell thuộc `components/layout/`), `expo-project-structure` (`screens/` chỉ chứa thân màn hình mà route render).
- **Vấn đề:** `src/screens/app-header/` **không phải màn hình** (không có route nào render nó). Nó là app-wide shell bị đẩy vào `src/screens/` để lách rule `components` không được import `features`. Tệ hơn, `push-notifications.tsx` là bộ điều khiển runtime push toàn app (được mount ở `src/app/(app)/_layout.tsx:27`) — không hề thuộc header — nhưng bị nhét chung vào `src/screens/app-header/` chỉ để dùng ké `useNotificationAccount`.
- **Cách sửa cụ thể:**
  - Tạo tầng shell rõ ràng `src/shell/` (khai báo trong `eslint.boundaries.js`: được import `features`, `components`, `lib`, `stores`, `hooks`; cấm import `app`, `screens`; `screens` và `app` được import `shell`):
    - `src/shell/app-header/index.tsx` + tách `inbox-button.tsx`, `settings-avatar-button.tsx` (hoặc giữ phần khung pure ở `src/components/layout/app-header.tsx` nhận slot `trailing`).
    - `src/shell/push-notifications-host.tsx` (thay cho `src/screens/app-header/push-notifications.tsx`, tách logic theo `ACC-LOGIC-02`).
    - Xoá `src/screens/app-header/use-notification-account.ts` sau khi gộp vào `ACC-DUP-01`.

#### `ACC-ARCH-04`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/app/(app)/_layout.tsx:11-31`
  - `src/app/(auth)/index.tsx:3`, `src/app/(auth)/sign-in.tsx:1`, `src/app/(auth)/forgot-password.tsx:1`
  - `src/app/(app)/settings/{index,account,home,notifications,privacy,sessions}.tsx:1`
  - `src/screens/settings/{index,account,sessions}.tsx`, `src/screens/settings/{home,notifications,privacy}.tsx`, `src/screens/notifications/index.tsx:350`
- **Quy tắc bị vi phạm:** `AGENTS.md:52` ("`src/app` is routes only"), `docs/architecture.md` ("Routes are thin: params in, screen out"), `expo-project-structure`.
- **Vấn đề:**
  1. `src/app/(app)/_layout.tsx:13-29` gọi `useQuery(homeQuery())`, nhánh `if (home.data === null)` trả về `<NoHome />` + `<SnackbarHost />`, rồi nhánh dưới lại lặp `<SnackbarHost aboveTabBar={(segments as string[]).includes('(tabs)')} />`. Việc nhân đôi `<SnackbarHost />` khiến snackbar bị remount khi user vừa vào nhà; ngoài ra còn ép kiểu `(segments as string[])`.
  2. Quy ước export giữa `src/app` và `src/screens` chia làm 3 kiểu: `export { default } from ...` (6 route settings), `export { X as default } from ...` (3 route auth), và wrapper function `export default function XRoute()` (`+not-found`, `notifications`). Bên trong `src/screens/`, một số file chỉ `export default` (`settings/index`, `account`, `sessions`), một số file export cả named lẫn default (`home`, `notifications`, `privacy`, `notifications/index`), số khác chỉ named export (`auth/*`, `no-home`, `not-found`, `route-error`).
- **Cách sửa cụ thể:**
  - Trong `src/app/(app)/_layout.tsx`: đặt 1 `<SnackbarHost />` duy nhất bọc ngoài nhánh `home.data === null` vs `<Stack>` (hoặc tách `<HomeGate>` về `src/shell/home-gate.tsx`; **cần kiểm** khả năng dùng `Stack.Protected` như `src/app/_layout.tsx` để không phải unmount cả Stack). Thay cast `(segments as string[]).includes('(tabs)')` bằng helper `isInTabs(segments)`.
  - Chốt 1 quy ước duy nhất: mọi screen trong `src/screens/` chỉ export named (`export function AccountScreen()`), mọi file route trong `src/app/` dùng chung 1 pattern (wrapper `export default function ...Route()` hoặc `export { ...Screen as default }`).

---

### Nhóm B — File quá lớn & nhiều component trong một file

#### `ACC-SIZE-01`
- **Mức:** `MUST`
- **Vị trí:** `src/screens/settings/account.tsx:1-544` (544 dòng; `ProfileCardSkeleton` 59–73, `ValueSkeleton` 76–82, `AccountScreen` 84–544; 13 `useState` ở 87–99; `renderBody` 202 dòng ở 230–431; inline language `Actionsheet` ở 476–502).
- **Quy tắc bị vi phạm:** `vercel-composition-patterns`, `docs/components.md` (tránh monolithic component).
- **Vấn đề:** Một file duy nhất ôm 6 trách nhiệm: fetch `me` + `account`, điều phối step-up cho 3 hành động (`unlink_google`, `totp_off`, `delete`), xử lý lỗi delete account, điều phối `accountAction` Keycloak, chọn ngôn ngữ (nhúng inline trong khi `AppearanceSheet` và `AboutSheet` tách riêng), và quản lý 13 biến `useState` rời rạc (9 trong số đó là các overlay/modal loại trừ lẫn nhau).
- **Cách sửa cụ thể:**
  - Đổi thành thư mục `src/screens/settings/account/`:
    - `src/screens/settings/account/index.tsx` (~120 dòng): vỏ màn hình + compose section + overlay.
    - `src/screens/settings/account/language-sheet.tsx`: tách `Actionsheet` chọn ngôn ngữ (dòng 476–502).
    - `src/screens/settings/account/account-security-list.tsx`: nhóm `ListGroup` các dòng tài khoản + `ProfileCardSkeleton` / `ValueSkeleton`.
    - `src/screens/settings/account/use-account-dialogs.ts`: gộp 9 state modal rời rạc thành 1 discriminated union `overlay: { type: 'name' | 'email' | 'password' | 'language' } | { type: 'confirm'; action: 'totp_off' | 'unlink_google' } | { type: 'stepUp'; purpose: StepUpPurpose } | { type: 'deleteConfirm'; stepUpToken: string | null } | null`.

#### `ACC-SIZE-02`
- **Mức:** `MUST`
- **Vị trí:** `src/screens/settings/home.tsx:1-538` (538 dòng; `MembersSkeleton` 57–74, `HomeSkeleton` 77–100, `HomeSettingsScreen` 102–536; 9 `useState` ở 120–128; 3 lần lặp `DetailHeader` ở 139, 158, 256; inline member `Actionsheet` 447–495; 3 `ConfirmDialog` 497–533).
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `vercel-composition-patterns`.
- **Vấn đề:** God screen 538 dòng gộp toàn bộ chỉnh sửa nhà, tạo/chia sẻ/xoay mã mời, form nhập mã mời cho viewer, tìm kiếm và quản trị danh sách thành viên, rời nhà, 1 sheet thành viên và 3 hộp thoại xác nhận. Lặp `DetailHeader` 3 lần do early-return ở mức root.
- **Cách sửa cụ thể:**
  - Đổi thành thư mục `src/screens/settings/home/`:
    - `src/screens/settings/home/index.tsx` (~120 dòng): 1 `DetailHeader` duy nhất + nhánh `undefined`/`null` cho phần body.
    - `src/screens/settings/home/invite-card.tsx`: thẻ tạo/chia sẻ/xoay mã mời (dòng 288–350) + handler `Share.share`.
    - `src/screens/settings/home/members-section.tsx`: tìm kiếm + danh sách thành viên + `MembersSkeleton` (dòng 352–427).
    - `src/screens/settings/home/member-actions-sheet.tsx`: `Actionsheet` đổi quyền + `ConfirmDialog` hạ cấp/xoá thành viên (dòng 447–521).

#### `ACC-SIZE-03`
- **Mức:** `MUST`
- **Vị trí:** `src/screens/settings/privacy.tsx:1-511` (511 dòng; `isValidCutoffDate` 57–63, `PermissionSkeleton` 66–80, `DetailLevelsSkeleton` 83–104, `SummaryRowSkeleton` 107–122, `PrivacySettingsScreen` 124–509; 10 `useState` ở 142–151; inline erase-history `Actionsheet` 442–486 và 2 `ConfirmDialog`).
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `vercel-composition-patterns`.
- **Vấn đề:** Nhồi 4 luồng nghiệp vụ độc lập (quyền Wappi, xem dữ liệu outbound & retention, tải dữ liệu cá nhân, xoá lịch sử điện & xoá chat Wappi), 4 component và hàm validate ngày vào cùng 1 file 511 dòng.
- **Cách sửa cụ thể:**
  - Đổi thành thư mục `src/screens/settings/privacy/`:
    - `src/screens/settings/privacy/index.tsx` (~130 dòng)
    - `src/screens/settings/privacy/wappi-privacy-section.tsx`: switch + radio + `PermissionSkeleton` + `DetailLevelsSkeleton`
    - `src/screens/settings/privacy/erase-history-flow.tsx`: toàn bộ state `eraseSheetOpen`/`eraseScope`/`cutoffDate`/`dateError`/`confirmOpen` + sheet + dialog xoá lịch sử (dòng 147–151, 216–244, 442–506)
    - `src/screens/settings/privacy/delete-chats-row.tsx`: row + `ConfirmDialog` xoá chat Wappi (dòng 376–389, 400–427)

#### `ACC-SIZE-04`
- **Mức:** `SHOULD`
- **Vị trí:** `src/screens/notifications/index.tsx:1-350` (`DoneAllIcon` 45–67, `NotificationTile` 71–86, `InboxSkeleton` 89–109, `NotificationsScreen` 115–348, `renderBody()` 181–311).
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `vercel-composition-patterns`.
- **Vấn đề:** File 350 dòng chứa cả định nghĩa SVG icon `createIcon`, 2 sub-component và 1 hàm `renderBody()` dài 130 dòng ôm hết mọi trạng thái (guest, chưa có id, loading/error/offline, empty, grouped list).
- **Cách sửa cụ thể:**
  - Đưa `DoneAllIcon` sang `src/components/action-icons.tsx` (hoặc `src/components/icons/`).
  - Tách `NotificationRow` + `NotificationTile` sang `src/features/notifications/components/notification-row.tsx`.
  - Tách `InboxSkeleton` sang `src/screens/notifications/inbox-skeleton.tsx` và bỏ hàm `renderBody()` lồng bên trong component bằng sub-component rõ ràng.

#### `ACC-SIZE-05`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/screens/settings/home-edit-sheet.tsx:1-261` (chứa 3 `Actionsheet` liền nhau: form chính + picker ngày + picker tỉnh)
  - `src/screens/settings/notifications.tsx:1-291` (3 component + inline email consent sheet + lặp `DetailHeader`)
  - `src/screens/settings/sessions.tsx:1-252` (`formatRelativeTime` + `SessionsSkeleton` + `SessionsScreen` + `renderBody` 80 dòng)
  - `src/screens/settings/privacy-data.tsx:1-143` (2 exported sheet `OutboundDataSheet`, `RetentionSheet` trong 1 file)
  - `src/screens/settings/index.tsx:1-240` (3 component + `renderBody` 120 dòng)
  - `src/screens/auth/sign-in.tsx:1-260` (1 component 219 dòng ôm language toggle, offline, error, Google, email, demo, legal footer)
  - `src/screens/app-header/index.tsx:1-98` (3 exported component `InboxButton`, `SettingsAvatarButton`, `AppHeader` chung 1 file)
- **Quy tắc bị vi phạm:** `expo-project-structure` ("one named export each" cho reusable UI), `vercel-composition-patterns`.
- **Cách sửa cụ thể:**
  - `home-edit-sheet.tsx`: tách `OptionPickerSheet` (dùng chung cho picker ngày chốt số & tỉnh/thành) và đưa `buildHomePatch` ra `src/features/household/home-patch.ts`.
  - `privacy-data.tsx`: tách thành 2 file `outbound-data-sheet.tsx` và `retention-sheet.tsx` trong `src/features/privacy/components/`.
  - `notifications.tsx`: tách `email-consent-sheet.tsx` và bỏ lặp `DetailHeader`.
  - `sessions.tsx`: đưa `formatRelativeTime` về `src/lib/format.ts`.
  - `app-header/index.tsx`: tách `inbox-button.tsx` và `settings-avatar-button.tsx` bên cạnh `index.tsx` trong `src/shell/app-header/`.
  - `sign-in.tsx`: tách `src/screens/auth/legal-footer.tsx` (dòng 231–249) và `src/screens/auth/language-toggle.tsx` (dòng 34–37, 54, 111–120).

---

### Nhóm C — Logic nghiệp vụ nằm trong screen

#### `ACC-LOGIC-01`
- **Mức:** `MUST`
- **Vị trí:**
  - `src/screens/auth/sign-in.tsx:31` (`const emailSchema = z.string().trim().pipe(z.email())` tự định nghĩa lại, lệch với `emailInputSchema` có `.max(320)` ở `src/features/profile/schemas.ts:60`, trong khi `src/screens/auth/forgot-password.tsx:13` lại import `emailInputSchema` từ `@/features/profile/schemas`)
  - `src/screens/auth/forgot-password.tsx:32-37` (map lỗi `429` / `rate_limited` trực tiếp trong screen thay vì `src/features/auth/auth-error.ts`)
  - `src/screens/settings/home.tsx:245-249` (map `errorCode(error) === 'home_read_only'` trực tiếp trong screen thay vì `use-home-error.ts`)
  - `src/screens/settings/step-up-sheet.tsx:55-58` (bắt `errorCode(error) === 'step_up_browser'` trực tiếp thay vì helper ở `src/features/profile/step-up-error.ts`)
  - `src/screens/settings/home-edit-sheet.tsx:61-80,93-95` (parse số/dấu phẩy, validate từng `shape`, tính diff `HomePatch` trong render body, và invalidate chéo `weatherKeys.home(home.id)`)
  - `src/screens/settings/privacy.tsx:55-63,159-170` (`isValidCutoffDate`, tính `distinctParties`, `retentionSummary`)
  - `src/screens/settings/privacy-data.tsx:31-35` (regex đổi tên party/kind sang key i18n)
  - `src/screens/no-home/invite-form.tsx:10,30-38` (hardcode `MAX_INVITE_LENGTH = 32` và tự `if` validate thay vì Zod schema)
  - `src/screens/settings/sessions.tsx:26-56` (`formatRelativeTime`)
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `wattprint-nextjs/docs/project-structure.md` §1 & §3 (`schemas.ts` là nguồn sự thật duy nhất; domain logic đặt ở `features/<name>/`).
- **Vấn đề:** Validation, error-code mapping và biến đổi dữ liệu nghiệp vụ nằm rải rác ở tầng UI screen, gây lệch luật giữa 2 màn hình (như email validation không đồng nhất giữa `sign-in.tsx` và `forgot-password.tsx`), khó unit test độc lập và làm phình screen.
- **Cách sửa cụ thể:**
  - Đặt `emailInputSchema` dùng chung vào `src/lib/validation.ts` (dùng ở cả `sign-in.tsx`, `forgot-password.tsx`, `profile/schemas.ts`).
  - Đưa `rate_limited` vào `src/features/auth/auth-error.ts`; đưa `isStepUpBrowserRequired` vào `src/features/profile/step-up-error.ts`; đưa `leaveHomeErrorText` / `home_read_only` vào `src/features/household/hooks/use-home-error.ts`.
  - Tạo `inviteCodeSchema` trong `src/features/household/schemas.ts`; tạo `buildHomePatch` trong `src/features/household/home-patch.ts` (+ test).
  - Đưa `isValidCutoffDate` vào `src/features/privacy/schemas.ts`, `countOutboundParties` & `summarizeRetention` vào `src/features/privacy/summary.ts`.
  - Đưa `formatRelativeTime` vào `src/lib/format.ts`.

#### `ACC-LOGIC-02`
- **Mức:** `SHOULD`
- **Vị trí:** `src/screens/app-header/push-notifications.tsx:33-134` (3 `useEffect` hạ tầng ở dòng 43–96 trộn chung với JSX `Actionsheet` ở 106–133).
- **Quy tắc bị vi phạm:** `vercel-composition-patterns` (`state-decouple-implementation`), `docs/architecture.md`.
- **Vấn đề:** Một component duy nhất vừa cấu hình `setNotificationHandler`, đăng ký `watchPushInbox` + điều hướng router, đăng ký `addPushTokenListener` + `onlineManager.subscribe` + `pushDevice.sync`, vừa tự gọi `usePushPromptStore.getState().dismiss()` trong `useEffect`, vừa render UI `Actionsheet`.
- **Cách sửa cụ thể:**
  - Tách `src/features/notifications/hooks/use-push-inbox-sync.ts` và `src/features/notifications/hooks/use-push-token-sync.ts`.
  - Tách UI thành `src/features/notifications/components/watch-push-prompt-sheet.tsx`.
  - Ghép ở `src/shell/push-notifications-host.tsx`.

---

### Nhóm D — Code lặp giữa các screen

#### `ACC-DUP-01`
- **Mức:** `MUST`
- **Vị trí:**
  - `src/screens/app-header/index.tsx:51-58`
  - `src/screens/app-header/use-notification-account.ts:5-17`
  - `src/screens/settings/index.tsx:89-91,112-115`
  - `src/screens/settings/account.tsx:101,105-106,239-241`
  - `src/screens/settings/home.tsx:107-110,282`
  - `src/screens/settings/notifications.tsx:85-88`
- **Quy tắc bị vi phạm:** `docs/architecture.md` & `docs/components.md` §8 (trích xuất khi >= 2 nơi cần).
- **Vấn đề:** 6 file lặp lại cùng một công thức kết hợp `useAuthStore((s) => s.user)` + `useMe()` + `isGuestEmail(...)` để suy ra `id`, `email`, `isGuest`, `displayName` — và lệch nhau ở chi tiết fallback `authUser?.full_name` (`app-header:58` có, `settings/index.tsx:115` và `account.tsx:240` lại thiếu).
- **Cách sửa cụ thể:**
  - Chuyển hàm thuần `isGuestEmail` từ `src/features/auth/guest.ts` sang `src/lib/guest.ts` (vì không phụ thuộc gì vào `features/auth`, chỉ check đuôi `@guest.wattprint.local`) — hoặc đặt hook tổng hợp ở `src/shell/use-current-account.ts`.
  - Tạo 1 hook duy nhất `src/features/profile/hooks/use-current-account.ts` trả về `{ id, email, fullName, isGuest, ready, me }`, thay thế cả `useNotificationAccount` và 5 đoạn copy-paste.

#### `ACC-DUP-02`
- **Mức:** `MUST`
- **Vị trí:**
  - `src/screens/auth/sign-in.tsx:30` (`const SafeArea = withUniwind(SafeAreaView);`)
  - `src/screens/no-home/index.tsx:21` (`const SafeArea = withUniwind(SafeAreaView);`)
  - `src/screens/auth/google-mark.tsx:5` (`const StyledImage = withUniwind(Image);` — đồng thời lặp với `src/components/avatar.tsx:8` và `src/components/floating-tab-bar.tsx:13`)
- **Quy tắc bị vi phạm:** `AGENTS.md:62` ("wrap third-party components with `withUniwind` once"), `docs/components.md:223`, `docs/performance.md:64`.
- **Vấn đề:** Gọi `withUniwind(...)` lặp lại nhiều lần cho cùng một component bên thứ ba (`SafeAreaView`, `expo-image` `Image`).
- **Cách sửa cụ thể:**
  - Tạo `src/components/safe-area.tsx` (`export const SafeArea = withUniwind(SafeAreaView)`) và `src/components/styled-image.tsx` (`export const StyledImage = withUniwind(Image)`), import dùng lại ở `sign-in.tsx`, `no-home/index.tsx`, `google-mark.tsx` (và thay luôn ở `avatar.tsx`, `floating-tab-bar.tsx`).

#### `ACC-DUP-03`
- **Mức:** `MUST`
- **Vị trí:** 14 khối `Actionsheet` trong 11 file:
  - `src/screens/app-header/push-notifications.tsx:107-132`
  - `src/screens/auth/demo-homes-sheet.tsx:128-143` (`isOpen`)
  - `src/screens/settings/about.tsx:26-49` (`open`)
  - `src/screens/settings/appearance.tsx:38-71` (`open`)
  - `src/screens/settings/name-sheet.tsx:58-97` (`isOpen`)
  - `src/screens/settings/step-up-sheet.tsx:99-175` (`isOpen`)
  - `src/screens/settings/password-sheet.tsx:101-156` (`isOpen`)
  - `src/screens/settings/email-sheet.tsx:121-214` (`isOpen`)
  - `src/screens/settings/account.tsx:476-502`
  - `src/screens/settings/home.tsx:447-495`
  - `src/screens/settings/home-edit-sheet.tsx:105-258` (3 sheet, `open`)
  - `src/screens/settings/notifications.tsx:258-286`
  - `src/screens/settings/privacy.tsx:442-486`
  - `src/screens/settings/privacy-data.tsx:39-80,94-141` (2 sheet, `open`)
- **Quy tắc bị vi phạm:** `docs/components.md` §2 & §8, `vercel-composition-patterns`.
- **Vấn đề:** Lặp 14 lần cùng 1 khung 6 tầng (`Actionsheet` -> `Backdrop` -> `Content` -> `DragIndicatorWrapper` -> `DragIndicator` -> `SheetHeader`), nhưng mỗi nơi bọc padding khác nhau (`pb-4` vs `pb-6` vs `View` ngoài `SheetHeader` vs không bọc) và đặt tên prop loạn giữa `open` và `isOpen`. Ngoài ra cách ẩn sheet mẹ khi mở `StepUpSheet` cũng lệch: `PasswordSheet:101` giữ mount với `isOpen={!stepUpOpen}`, còn `EmailSheet:120` unmount `{!stepUpOpen ? <Actionsheet ... /> : null}`.
- **Cách sửa cụ thể:**
  - Tạo `src/components/bottom-sheet.tsx` nhận `open`, `onClose`, `title`, `closeLabel`, tùy chọn `onConfirm`/`confirmLabel`, `accessibilityLabel`, `children` và gắn sẵn safe-area bottom padding thống nhất.
  - Chuẩn hóa toàn bộ sheet dùng chung prop `open` (đồng bộ với `ConfirmDialog`).

#### `ACC-DUP-04`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/screens/auth/sign-in.tsx:39-40,44` & `src/screens/settings/privacy.tsx:50-51,128` (`useSyncExternalStore` theo dõi `onlineManager`; cũng lặp thêm 2 lần ở `screens/wappi/`)
  - `src/screens/auth/demo-homes-sheet.tsx:33-40` (tự định nghĩa lại `initialsOf(name)` dù đã có `src/lib/initials.ts`)
- **Quy tắc bị vi phạm:** `docs/architecture.md` & `docs/components.md` §8.
- **Vấn đề:** Boilerplate `subscribeOnline` / `getOnlineSnapshot` / `useSyncExternalStore` bị copy-paste nhiều screen. Riêng `demo-homes-sheet.tsx:33-40` tự viết lại `initialsOf` không xử lý Unicode surrogate pairs (`[...str]`) và không dùng `toLocaleUpperCase()`, dù `src/lib/initials.ts` đã tồn tại và được 4 file khác dùng.
- **Cách sửa cụ thể:**
  - Tạo `src/hooks/use-online.ts` export `useOnline()` và dùng thay ở `sign-in.tsx`, `privacy.tsx` (và `forgot-password.tsx`).
  - Xoá `initialsOf` cục bộ ở `demo-homes-sheet.tsx:33-40`, dùng `@/lib/initials` (**cần kiểm:** `src/lib/initials.ts` lấy từ đầu + từ cuối nên `"Nhà Cầu Giấy"` -> `"NG"`, còn bản cục bộ lấy 2 từ cuối -> `"CG"` và `demo-homes-sheet.test.tsx:51` đang assert `'CG'`; nên cân nhắc thêm option hoặc hàm `placeInitialsOf` trong `src/lib/initials.ts` nếu cố ý giữ `'CG'`).

#### `ACC-DUP-05`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/screens/settings/index.tsx:122,227-234`
  - `src/screens/settings/account.tsx:248,434-441`
  - `src/screens/settings/home.tsx:82,93,254-276,290,354`
  - `src/screens/settings/notifications.tsx:150-162,213,232`
  - `src/screens/settings/privacy.tsx:247-259,267`
  - `src/screens/settings/sessions.tsx:144-148,210-217`
  - `src/screens/notifications/index.tsx:220-224,254-261,314-344`
  - `src/screens/auth/forgot-password.tsx:40-53`
- **Quy tắc bị vi phạm:** `docs/components.md` §8, `docs/design-system.md` (nhất quán spacing & accessibility).
- **Vấn đề:**
  1. Cả 8 màn hình detail đều lặp `<View className="bg-background flex-1"><View className="px-4"><DetailHeader ... /></View><ScrollView ... /></View>`, nhưng chia làm 2 kiểu padding đáy: 5 màn hình dùng `useSafeAreaInsets().bottom` (`Math.max(bottom, 24)`), còn 3 màn hình (`settings/index.tsx`, `account.tsx`, `forgot-password.tsx`) dùng `pb-8` cố định.
  2. Dù đã có `src/components/section-label.tsx` (có `accessibilityRole="header"`), chỉ `settings/index.tsx` dùng nó; 3 màn hình `home.tsx` (82, 93, 290, 354), `notifications.tsx` (213, 232), `privacy.tsx` (267) tự viết `<Text size="sm" className="text-muted-foreground px-2 font-semibold">` làm **mất `accessibilityRole="header"`** trên section label.
- **Cách sửa cụ thể:**
  - Tạo `src/components/detail-screen.tsx` gói sẵn `DetailHeader` + container + safe-area bottom padding thống nhất.
  - Thay tất cả section label viết tay ở `home.tsx`, `notifications.tsx`, `privacy.tsx` bằng `<SectionLabel>`.

#### `ACC-DUP-06`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/screens/settings/account.tsx:120-129` và `src/screens/settings/step-up-sheet.tsx:82-93` (lặp nhánh map `status` của `accountAction`/`reauth` sang snackbar)
  - `src/screens/settings/index.tsx:32` và `src/screens/settings/account.tsx:56` (lặp `const noop = () => undefined;` chỉ để ép `ListRow` render `Pressable` với `accessibilityRole="button"` khi `disabled`)
  - `src/screens/auth/sign-in.tsx:34-37` (hardcode `LANGUAGES` thay vì `SUPPORTED_LANGUAGES` từ `@/i18n` như `account.tsx:42`)
  - `src/screens/settings/index.tsx:118` và `src/screens/settings/about.tsx:23` (lặp `Constants.expoConfig?.version ?? '0.0.0'`)
  - `src/screens/settings/settings-icons.tsx:1-68` và `src/screens/notifications/index.tsx:45-67` (custom `createIcon` rải trong `screens/` thay vì gom cạnh `src/components/action-icons.tsx`)
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `docs/components.md` §8.
- **Cách sửa cụ thể:**
  - Tạo `src/features/auth/account-action-status.ts` map `status -> i18n key` dùng chung cho `account.tsx` và `step-up-sheet.tsx`.
  - Tạo `src/lib/app-version.ts` (hoặc export `APP_VERSION` từ `src/lib/app-info.ts`).
  - Export `LANGUAGE_LABELS` từ `src/i18n/index.ts` dùng cho `sign-in.tsx`.
  - Gom `settings-icons.tsx` và `DoneAllIcon` về `src/components/icons/` (cạnh `action-icons.tsx`).

---

### Nhóm E — Composition patterns & Boolean props

#### `ACC-COMP-01`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/screens/settings/password-sheet.tsx:26-32` (`isOpen`, `hasPassword`, `totp` — 3 boolean props trên 1 component)
  - `src/screens/settings/step-up-sheet.tsx:25-31` (`isOpen`, `totp` — boolean kỹ thuật để rẽ luồng UI)
  - `src/screens/app-header/index.tsx:31` (`<RoundIconButton bare ... />` — boolean thay vì `variant`)
  - `src/app/(app)/_layout.tsx:28` (`<SnackbarHost aboveTabBar={...} />` — boolean thay vì `placement="default" | "aboveTabBar"`)
  - `src/screens/no-home/invite-form.tsx:12-22` (nhận `acceptInvite: ReturnType<typeof useAcceptInvite>` lẫn `pending?: boolean`)
  - `src/screens/settings/settings-query-state.tsx:7-22` (nhận `Pick<UseQueryResult, ...>`; chỉ dùng ở 2 screen trong khi 6 screen khác tự viết lại `isError`/`paused`/`skeleton`)
- **Quy tắc bị vi phạm:** `docs/components.md` §3 (`architecture-avoid-boolean-props`, `patterns-explicit-variants`) & §6 (`state-decouple-implementation`), `vercel-composition-patterns`.
- **Vấn đề:**
  1. `PasswordSheet` và `StepUpSheet` dùng boolean props để đổi mode hiển thị/hành vi thay vì union prop tường minh (`mode: 'set' | 'change'`, `method: 'browser' | 'code'`) hoặc explicit variants.
  2. `InviteForm` rò rỉ kiểu trả về của TanStack Mutation (`ReturnType<typeof useAcceptInvite>`) vào props, buộc mọi screen cha (`no-home/index.tsx:26`, `settings/home.tsx:131`) phải tự khởi tạo mutation hộ rồi truyền xuống.
  3. `SettingsQueryState` tạo ra nhưng mới dùng ở `privacy.tsx` và `notifications.tsx`; 6 chỗ khác (`settings/index`, `account`, `home`, `sessions`, `notifications/index`, `demo-homes-sheet`) vẫn viết lặp khối `if (isError) ... else if (paused) ...`.
- **Cách sửa cụ thể:**
  - `PasswordSheet`: đổi `hasPassword` -> `mode: 'set' | 'change'`, `totp` -> `stepUpMethod: 'browser' | 'code'`.
  - `StepUpSheet`: đổi `totp: boolean` -> `method: 'browser' | 'code'`.
  - `InviteForm` (khi chuyển về `src/features/household/components/invite-form.tsx`): tự gọi `useAcceptInvite()` bên trong, nhận `disabled?: boolean`, `onAttempt?: () => void`, `onJoined: () => void`.
  - Nâng `SettingsQueryState` thành `src/components/states/query-gate.tsx` (hoặc `QuerySectionState`) và dùng nhất quán trên tất cả screen.
  - Ở call site `RoundIconButton` (`app-header/index.tsx:31`) và `SnackbarHost` (`(app)/_layout.tsx:28`): khi refactor 2 shared component này, đổi `bare` -> `variant="ghost"` và `aboveTabBar` -> `placement="above-tabs"`.

---

### Nhóm F — Lists, Performance, Data Fetching & State / Loading / Error / Empty

#### `ACC-LIST-01`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/screens/notifications/index.tsx:220-309` (danh sách thông báo hộp thư dùng `ScrollView` + `.map()`)
  - `src/screens/settings/privacy-data.tsx:50-78` (nhật ký dữ liệu outbound 30 ngày dùng `ScrollView` + `.map()`)
  - `src/screens/settings/home-edit-sheet.tsx:236-256` (63 tỉnh/thành phố dùng `ScrollView` + `.map()`)
  - `src/screens/settings/home.tsx:394-421` (danh sách thành viên nhà dùng `ScrollView` + `.map()`)
- **Quy tắc bị vi phạm:** `docs/performance.md` §2 (`ScrollView` chỉ cho nội dung ngắn, có chặn trên; `FlatList`/`FlashList` cho danh sách lớn), `vercel-react-native-skills` (`list-performance-virtualize`).
- **Vấn đề:** `notifications/index.tsx` và `privacy-data.tsx` render danh sách từ backend mà không dùng virtualized list (**cần kiểm** giới hạn bản ghi tối đa của endpoint `GET /notifications` và `GET /privacy/outbound` ở FastAPI; nếu backend không chặn cứng <= 50–100 dòng thì `ScrollView` sẽ gây giật khi cuộn và tốn RAM). Riêng danh sách 63 tỉnh trong `home-edit-sheet.tsx` nằm trong `Actionsheet` nên dùng `ActionsheetFlatList` (gluestack đã vendor sẵn trong `src/components/ui/actionsheet`) thay vì `ScrollView` + `.map()`.
- **Cách sửa cụ thể:**
  - `home-edit-sheet.tsx`: thay `ScrollView` picker tỉnh (và picker 28 ngày) bằng `ActionsheetFlatList` (hoặc `FlatList`) có `keyExtractor` hoisted.
  - `notifications/index.tsx`: nếu hộp thư có thể vượt ~100 mục (cần kiểm backend), chuyển sang `FlashList` v2 với `data` đã flatten gồm `{ type: 'header' } | { type: 'item' }` và `getItemType` + `keyExtractor` hoisted.

#### `ACC-PERF-01`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/screens/settings/sessions.tsx:51,160` (`new Intl.RelativeTimeFormat(locale, ...)` chạy trong `.map()` mỗi lần render; tương tự `formatVnDayLabel` tạo mới `Intl.DateTimeFormat` mỗi lần gọi ở `notifications/index.tsx:266`, `privacy-data.tsx:64,116`)
  - `src/screens/settings/home-edit-sheet.tsx:82-86` & `src/screens/settings/privacy.tsx:159-170` (`useMemo` thủ công cho phép tính nhỏ trong khi React Compiler đã bật)
  - `src/screens/settings/index.tsx:95-98` (fetch `membersQuery(homeId)` kể cả khi `home.data?.isDemo === true`)
  - `src/screens/settings/home-edit-sheet.tsx:48` (fetch `provincesQuery()` ngay khi mở sheet dù `provinceCode === null` và user chưa mở picker tỉnh)
- **Quy tắc bị vi phạm:** `vercel-react-native-skills` (`js-hoist-intl`), `docs/components.md` §7 & `docs/performance.md` §6 (không thêm `useMemo` theo thói quen khi `reactCompiler: true`), `docs/data-fetching.md`.
- **Vấn đề:**
  1. `new Intl.RelativeTimeFormat` rất tốn chi phí khởi tạo, không được tạo lại trong vòng lặp `.map()`.
  2. `settings/index.tsx:95-98` bắn thừa `GET /homes/:id/members` cho nhà mẫu (trái ngược `home.tsx:114` dùng `canListMembers = Boolean(home.data && !home.data.isDemo)` — bằng chứng: `settings.test.tsx:208` buộc phải mock `fetchMembers` cho demo guest).
  3. `useMemo` thủ công xuất hiện lẻ tẻ ở 2 file trong khi phần còn lại giao cho React Compiler.
- **Cách sửa cụ thể:**
  - Cache `Intl.RelativeTimeFormat` (và `Intl.DateTimeFormat`) theo key `locale + options` ở module scope trong `src/lib/format.ts`.
  - Sửa `src/screens/settings/index.tsx:97` thành `enabled: homeId.length > 0 && !home.data?.isDemo`.
  - Sửa `src/screens/settings/home-edit-sheet.tsx:48` thành `useQuery({ ...provincesQuery(), enabled: Boolean(provinceCode) || picker === 'province' })`.
  - Bỏ 3 `useMemo` thủ công ở `home-edit-sheet.tsx:82-86` và `privacy.tsx:159-170`.

#### `ACC-STATE-01`
- **Mức:** `MUST`
- **Vị trí:**
  - `src/screens/auth/sign-in.tsx:62,75-97` (không gọi `reset()` mutation còn lại -> lỗi cũ của `signInGuest` dính trên banner khi user chuyển sang bấm `signIn`, và ngược lại)
  - `src/screens/settings/home.tsx:155-166` (khi `home.data === null`, hiện nhầm `t('home.membersEmpty')` "Chưa có thành viên" thay vì "Chưa vào nhà")
  - `src/screens/settings/notifications.tsx:176-186` (khi `permission === undefined` đang chờ check, hiện giả `notifications.device.off` "Đang tắt" gây nháy trạng thái sai)
  - `src/screens/settings/index.tsx:123-125`, `account.tsx:249-256`, `home.tsx:369-375`, `notifications.tsx:163-165`, `privacy.tsx:260-262`, `sessions.tsx:149-155` (khi background refresh lỗi nhưng đã có cached data, render nguyên block `<ErrorState>` thay vì `<Banner tone="error">` như `docs/data-fetching.md:34`)
  - `src/screens/notifications/index.tsx:209-217` (ngược lại, refetch lỗi chỉ hiện `<Banner>` cứng `loadFailed`, mất nút thử lại và không có error message `selectable`)
  - `src/screens/settings/home-edit-sheet.tsx:115,121-131` (báo lỗi `nameRequired` ngay khi đang gõ chưa submit; nút Lưu ẩn hẳn không có spinner/indicator khi `update.isPending`, không chặn đóng sheet lúc đang lưu)
  - `src/screens/settings/index.tsx:213`, `src/screens/no-home/index.tsx:103` (`signOut.mutate()` không có `onError` feedback — **cần kiểm** xem `signOutAndClear` có bao giờ throw không)
  - `src/screens/settings/account.tsx:158-169`, `email-sheet.tsx:89-94,204`, `password-sheet.tsx:86-90` (step-up token `null` mang 2 nghĩa ngầm "chưa có token" vs "đã reauth qua browser"; `email-sheet.tsx:204` tái sử dụng `stepUpToken` cũ khi bấm Gửi lại mã; `password-sheet.tsx:89` gửi lại raw `password`)
- **Quy tắc bị vi phạm:** `docs/data-fetching.md` (loading/error/empty & failed refresh banner), `AGENTS.md:85` (error text `selectable`), độ đúng đắn của state machine.
- **Vấn đề:** Tổng hợp nhiều bug UX/state thực sự trong các luồng tài khoản, đăng nhập và tải dữ liệu.
- **Cách sửa cụ thể:**
  - `sign-in.tsx`: gọi `signInGuest.reset()` trong `handleGoogle`/`handleEmail` và `signIn.reset()` trong `handleSelectDemo`.
  - `home.tsx:163`: đổi `t('home.membersEmpty')` thành `t('settings.noHome')` (hoặc thêm key `home.noHome`).
  - `settings/notifications.tsx:175-186`: khi `permission === undefined`, hiển thị skeleton (`<Bone className="h-5 w-14" />`) thay vì text `"Đang tắt"`.
  - Tạo `src/components/states/refresh-error-banner.tsx` (dùng `<Banner tone="error">` + error text `selectable` + nút Retry gọn) để thống nhất cách báo lỗi refresh trên tất cả 7 màn hình (`settings/index`, `account`, `home`, `notifications`, `privacy`, `sessions`, `notifications/index`).
  - `home-edit-sheet.tsx`: chỉ hiện lỗi trường sau khi touch/submit (hoặc blur); thêm trạng thái `isPending` (disable input + spinner nút Lưu) và bỏ qua `onClose` khi đang lưu.
  - Chuẩn hóa kết quả step-up thành union `{ kind: 'token'; token: string } | { kind: 'reauthenticated' }` thay vì `string | null`, và xoá `stepUpToken` sau khi dùng ở `email-sheet.tsx`.

#### `ACC-STATE-02`
- **Mức:** `MINOR`
- **Vị trí:**
  - `src/screens/notifications/index.tsx:124-129` (điều chỉnh `expandedId` trong render khi `initialExpandedId` đổi: nếu `initialExpandedId` đổi về `undefined` không reset, và tap lại cùng `notificationId` từ push sau khi collapse không mở lại)
  - `src/screens/auth/forgot-password.tsx:16-102` (không có offline banner/disable như `sign-in.tsx`, `ButtonSpinner` dòng 96 thiếu `importantForAccessibility="no-hide-descendants"`)
- **Quy tắc bị vi phạm:** Nhất quán UX & a11y giữa các màn hình auth (`docs/design-system.md`).
- **Cách sửa cụ thể:**
  - `forgot-password.tsx`: dùng `useOnline()` để hiển thị offline banner + disable nút giống `sign-in.tsx`, thêm `importantForAccessibility="no-hide-descendants"` cho `ButtonSpinner`.
  - `notifications/index.tsx`: nếu route truyền thêm timestamp/nonce hoặc xử lý trong `useFocusEffect`, user bấm lại cùng thông báo từ khay push vẫn mở rộng đúng mục.

---

### Nhóm G — i18n, UI / Safe Area & Testing

#### `ACC-I18N-01`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/screens/app-header/index.tsx:67`, `src/screens/settings/index.tsx:132`, `src/screens/settings/account.tsx:264`: `initialsOf(displayName, 'K')` (hardcode chữ `'K'` của tiếng Việt `"Khách"`, sai khi app ở tiếng Anh `"Guest"`)
  - `src/screens/auth/sign-in.tsx:133`: ``{`${t('states.pausedTitle')}. ${t('states.pausedDescription')}`}`` (ghép 2 key bằng `. ` cứng)
  - `src/screens/settings/privacy.tsx:403`: ``body={`${t('wappi.history.deleteAllBody')} ${t('privacy.deleteChats.sent')}`}`` (ghép 2 câu bằng khoảng trắng cứng)
  - `src/screens/settings/index.tsx:220` (`WattPrint ${version}`) và `src/screens/settings/about.tsx:39` (`WattPrint`)
  - `src/screens/settings/privacy-data.tsx:31-35` (tạo key động bằng regex `id.replace(/ (\w)/g, ...)` + `i18n.exists(key)`)
  - `src/screens/settings/notifications.tsx:144` & `src/screens/settings/privacy.tsx:179`: ép kiểu `t(privacyErrorKey(error) as 'privacy.errors.failed')`
  - `src/screens/settings/privacy.tsx:495`, `privacy-data.tsx:64,116,135`, `sessions.tsx:160`: dùng `i18n.language` trong khi `home.tsx:104` và `notifications/index.tsx:117` dùng `i18n.resolvedLanguage ?? i18n.language`
- **Quy tắc bị vi phạm:** `AGENTS.md:85` (user-visible strings dùng i18n keys en & vi), type-safe i18n.
- **Cách sửa cụ thể:**
  - Đổi `initialsOf(displayName, 'K')` thành `initialsOf(displayName)` (fallback `'WP'`) hoặc truyền fallback lấy từ `initialsOf(t('settings.guest.name'))`.
  - Sửa return type của `privacyErrorKey` (`src/features/privacy/privacy-error.ts`) thành union literal keys để bỏ `as 'privacy.errors.failed'`.
  - Thay regex key builder trong `privacy-data.tsx` bằng lookup map tĩnh `OUTBOUND_PARTY_KEYS` / `OUTBOUND_KIND_KEYS` trong `src/features/privacy/`.
  - Thêm key riêng cho câu ghép ở `privacy.tsx:403` (hoặc render 2 đoạn) và tạo hook nhỏ `useLocale()` trả về `i18n.resolvedLanguage ?? i18n.language`.

#### `ACC-UI-01`
- **Mức:** `SHOULD`
- **Vị trí:**
  - `src/screens/not-found/index.tsx:3,10-20` (import `Text` thô từ `react-native` với `font-sans` thay vì `@/components/ui/heading`/`text` hoặc `@/components/states/empty-state`)
  - `src/screens/settings/index.tsx:122`, `src/screens/settings/account.tsx:248`, `src/screens/auth/forgot-password.tsx:51` (`ScrollView` dùng `pb-8` cố định, bỏ quên `useSafeAreaInsets().bottom`)
  - `src/screens/auth/sign-in.tsx:105` & `src/screens/no-home/index.tsx:54` (bọc `<SafeArea>` quanh `<ScrollView>` làm nội dung bị cắt cứng ở mép safe area)
  - `src/screens/settings/account.tsx:400-414` vs `src/screens/notifications/index.tsx:163-172` (2 kiểu bố cục Banner có nút hành động khác nhau)
- **Quy tắc bị vi phạm:** `docs/components.md`, `docs/design-system.md`, `vercel-react-native-skills` (`ui-safe-area-scroll`).
- **Cách sửa cụ thể:**
  - Viết lại `src/screens/not-found/index.tsx` dùng `<EmptyState title={t('notFound.title')} description={t('notFound.message')}><Button ... /></EmptyState>`.
  - Cộng `bottom` inset (hoặc dùng `DetailScreen` từ `ACC-DUP-05`) cho `settings/index.tsx`, `account.tsx`, `forgot-password.tsx`.
  - Ở `sign-in.tsx` và `no-home/index.tsx`: dùng `contentInsetAdjustmentBehavior="automatic"` (iOS) + inset top/bottom vào `contentContainerStyle` của `ScrollView` thay vì bọc `SafeAreaView` ngoài `ScrollView`.

#### `ACC-UI-02`
- **Mức:** `MINOR`
- **Vị trí:**
  - `src/screens/notifications/index.tsx:186,236` (`<EmptyState className="flex-none p-2" />` — override padding tại call site)
  - `src/screens/auth/demo-homes-sheet.tsx:79,85,90` (`<ErrorState|OfflineState|EmptyState className="flex-none py-8" />` — override padding tại call site)
  - `src/screens/settings/home.tsx:320-330` (tự dựng nút link bằng `<Pressable>` + `<Text underline>` thay vì `<Button variant="link" size="sm">`)
  - `src/screens/auth/google-mark.tsx:11` (`require('../../../assets/images/google.svg')` đường dẫn tương đối 3 cấp)
- **Quy tắc bị vi phạm:** `docs/components.md` §3 ("Not allowed at a call site: changing height, padding, text size or colour of a component").
- **Cách sửa cụ thể:**
  - Thêm variant `layout="inline" | "screen"` trong `src/components/states/state-style.ts` để bỏ mọi `className="flex-none py-8"` / `p-2`.
  - Thay `<Pressable>` ở `home.tsx:320-330` bằng `<Button variant="link" size="sm">`.
  - Kiểm tra `tsconfig.json` xem có nên thêm path alias cho `assets/` hay giữ quy ước relative cho `require(...)`.

#### `ACC-TEST-01`
- **Mức:** `MINOR`
- **Vị trí:** 16/18 file test trong phạm vi (`settings/*.test.tsx`, `auth/*.test.tsx`, `no-home/no-home.test.tsx`, `app-header/*.test.tsx`, `notifications/notifications.test.tsx`).
- **Quy tắc bị vi phạm:** Tính bảo trì và nhất quán test.
- **Vấn đề:**
  1. Cả 16 file test lặp đi lặp lại hàm `renderScreen` / `renderSheet` (tạo `QueryClient`, bọc `QueryClientProvider` + `GluestackUIProvider`/`OverlayProvider`) và `makeMutation`.
  2. 4 file (`home.test.tsx`, `home-edit-sheet.test.tsx`, `notifications.test.tsx`, `privacy.test.tsx`) không set `i18n.changeLanguage('vi')` trong `beforeEach`, phải viết regex song ngữ dài dòng (`/Create invite code|Tạo mã mời/i`), trái ngược các file test khác.
  3. 4 component sheet (`name-sheet.tsx`, `step-up-sheet.tsx`, `about.tsx`, `appearance.tsx`) chưa có file test colocated riêng (hiện chỉ phủ gián tiếp qua screen test — lưu ý bổ sung khi chuyển sang `features/*/components/`).
- **Cách sửa cụ thể:**
  - Tạo `src/test/render.tsx` (export `renderWithProviders`, `createTestQueryClient`, `makeMutationMock`) và chuẩn hóa ngôn ngữ mặc định trong `jest.setup.ts`.

---

## 4. Bảng phụ — Toàn bộ file trong phạm vi (62/62 file)

| File | Số dòng | Trạng thái / ID vấn đề |
| --- | ---: | --- |
| `src/app/_layout.tsx` | 66 | OK |
| `src/app/+native-intent.tsx` | 5 | OK |
| `src/app/+not-found.tsx` | 5 | OK |
| `src/app/(auth)/_layout.tsx` | 12 | OK |
| `src/app/(auth)/index.tsx` | 3 | `ACC-ARCH-04` |
| `src/app/(auth)/sign-in.tsx` | 1 | `ACC-ARCH-04` |
| `src/app/(auth)/forgot-password.tsx` | 1 | `ACC-ARCH-04` |
| `src/app/(app)/_layout.tsx` | 31 | `ACC-ARCH-03`, `ACC-ARCH-04`, `ACC-COMP-01` |
| `src/app/(app)/notifications.tsx` | 12 | OK |
| `src/app/(app)/settings/index.tsx` | 1 | `ACC-ARCH-04` |
| `src/app/(app)/settings/account.tsx` | 1 | `ACC-ARCH-04` |
| `src/app/(app)/settings/home.tsx` | 1 | `ACC-ARCH-04` |
| `src/app/(app)/settings/notifications.tsx` | 1 | `ACC-ARCH-04` |
| `src/app/(app)/settings/privacy.tsx` | 1 | `ACC-ARCH-04` |
| `src/app/(app)/settings/sessions.tsx` | 1 | `ACC-ARCH-04` |
| `src/screens/settings/index.tsx` | 240 | `ACC-ARCH-01`, `ACC-ARCH-04`, `ACC-SIZE-05`, `ACC-DUP-01`, `ACC-DUP-05`, `ACC-DUP-06`, `ACC-PERF-01`, `ACC-STATE-01`, `ACC-I18N-01`, `ACC-UI-01` |
| `src/screens/settings/about.tsx` | 51 | `ACC-ARCH-01`, `ACC-DUP-03`, `ACC-DUP-06`, `ACC-I18N-01` |
| `src/screens/settings/appearance.tsx` | 73 | `ACC-ARCH-01`, `ACC-DUP-03` |
| `src/screens/settings/account.tsx` | 544 | `ACC-ARCH-01`, `ACC-ARCH-04`, `ACC-SIZE-01`, `ACC-DUP-01`, `ACC-DUP-03`, `ACC-DUP-05`, `ACC-DUP-06`, `ACC-STATE-01`, `ACC-I18N-01`, `ACC-UI-01` |
| `src/screens/settings/email-sheet.tsx` | 226 | `ACC-ARCH-01`, `ACC-DUP-03`, `ACC-STATE-01` |
| `src/screens/settings/name-sheet.tsx` | 99 | `ACC-ARCH-01`, `ACC-DUP-03` |
| `src/screens/settings/password-sheet.tsx` | 167 | `ACC-ARCH-01`, `ACC-DUP-03`, `ACC-COMP-01`, `ACC-STATE-01` |
| `src/screens/settings/step-up-sheet.tsx` | 177 | `ACC-ARCH-01`, `ACC-LOGIC-01`, `ACC-DUP-03`, `ACC-DUP-06`, `ACC-COMP-01` |
| `src/screens/settings/home.tsx` | 538 | `ACC-ARCH-01`, `ACC-ARCH-02`, `ACC-ARCH-04`, `ACC-SIZE-02`, `ACC-LOGIC-01`, `ACC-DUP-01`, `ACC-DUP-03`, `ACC-DUP-05`, `ACC-LIST-01`, `ACC-STATE-01`, `ACC-UI-02` |
| `src/screens/settings/home-edit-sheet.tsx` | 261 | `ACC-ARCH-01`, `ACC-SIZE-05`, `ACC-LOGIC-01`, `ACC-DUP-03`, `ACC-LIST-01`, `ACC-PERF-01`, `ACC-STATE-01` |
| `src/screens/settings/notifications.tsx` | 291 | `ACC-ARCH-01`, `ACC-ARCH-04`, `ACC-SIZE-05`, `ACC-DUP-01`, `ACC-DUP-03`, `ACC-DUP-05`, `ACC-STATE-01`, `ACC-I18N-01` |
| `src/screens/settings/privacy.tsx` | 511 | `ACC-ARCH-01`, `ACC-ARCH-02`, `ACC-ARCH-04`, `ACC-SIZE-03`, `ACC-LOGIC-01`, `ACC-DUP-03`, `ACC-DUP-04`, `ACC-DUP-05`, `ACC-PERF-01`, `ACC-STATE-01`, `ACC-I18N-01` |
| `src/screens/settings/privacy-data.tsx` | 143 | `ACC-ARCH-01`, `ACC-SIZE-05`, `ACC-LOGIC-01`, `ACC-DUP-03`, `ACC-LIST-01`, `ACC-PERF-01`, `ACC-I18N-01` |
| `src/screens/settings/sessions.tsx` | 252 | `ACC-ARCH-01`, `ACC-ARCH-04`, `ACC-SIZE-05`, `ACC-LOGIC-01`, `ACC-DUP-05`, `ACC-PERF-01`, `ACC-STATE-01`, `ACC-I18N-01` |
| `src/screens/settings/settings-icons.tsx` | 68 | `ACC-ARCH-01`, `ACC-DUP-06` |
| `src/screens/settings/settings-query-state.tsx` | 22 | `ACC-ARCH-01`, `ACC-COMP-01` |
| `src/screens/settings/settings.test.tsx` | 246 | `ACC-TEST-01` |
| `src/screens/settings/account.test.tsx` | 497 | `ACC-TEST-01` |
| `src/screens/settings/email-sheet.test.tsx` | 123 | `ACC-TEST-01` |
| `src/screens/settings/password-sheet.test.tsx` | 109 | `ACC-TEST-01` |
| `src/screens/settings/home.test.tsx` | 368 | `ACC-TEST-01` |
| `src/screens/settings/home-edit-sheet.test.tsx` | 135 | `ACC-TEST-01` |
| `src/screens/settings/notifications.test.tsx` | 318 | `ACC-TEST-01` |
| `src/screens/settings/privacy.test.tsx` | 358 | `ACC-TEST-01` |
| `src/screens/settings/privacy-data.test.tsx` | 78 | `ACC-TEST-01` |
| `src/screens/settings/sessions.test.tsx` | 145 | `ACC-TEST-01` |
| `src/screens/auth/sign-in.tsx` | 260 | `ACC-SIZE-05`, `ACC-LOGIC-01`, `ACC-DUP-02`, `ACC-DUP-04`, `ACC-DUP-06`, `ACC-STATE-01`, `ACC-I18N-01`, `ACC-UI-01` |
| `src/screens/auth/forgot-password.tsx` | 102 | `ACC-LOGIC-01`, `ACC-DUP-05`, `ACC-STATE-02`, `ACC-UI-01` |
| `src/screens/auth/demo-homes-sheet.tsx` | 145 | `ACC-ARCH-01`, `ACC-DUP-03`, `ACC-DUP-04`, `ACC-UI-02` |
| `src/screens/auth/google-mark.tsx` | 16 | `ACC-DUP-02`, `ACC-UI-02` |
| `src/screens/auth/sign-in.test.tsx` | 212 | `ACC-TEST-01` |
| `src/screens/auth/forgot-password.test.tsx` | 89 | `ACC-TEST-01` |
| `src/screens/auth/demo-homes-sheet.test.tsx` | 88 | `ACC-TEST-01` |
| `src/screens/no-home/index.tsx` | 118 | `ACC-ARCH-02`, `ACC-DUP-02`, `ACC-STATE-01`, `ACC-UI-01` |
| `src/screens/no-home/invite-form.tsx` | 84 | `ACC-ARCH-01`, `ACC-LOGIC-01`, `ACC-COMP-01` |
| `src/screens/no-home/no-home.test.tsx` | 141 | `ACC-TEST-01` |
| `src/screens/app-header/index.tsx` | 98 | `ACC-ARCH-03`, `ACC-SIZE-05`, `ACC-DUP-01`, `ACC-COMP-01`, `ACC-I18N-01` |
| `src/screens/app-header/push-notifications.tsx` | 134 | `ACC-ARCH-03`, `ACC-LOGIC-02`, `ACC-DUP-03` |
| `src/screens/app-header/use-notification-account.ts` | 17 | `ACC-ARCH-03`, `ACC-DUP-01` |
| `src/screens/app-header/app-header.test.tsx` | 197 | `ACC-TEST-01` |
| `src/screens/app-header/push-notifications.test.tsx` | 192 | `ACC-TEST-01` |
| `src/screens/notifications/index.tsx` | 350 | `ACC-ARCH-02`, `ACC-ARCH-04`, `ACC-SIZE-04`, `ACC-DUP-05`, `ACC-DUP-06`, `ACC-LIST-01`, `ACC-STATE-01`, `ACC-STATE-02`, `ACC-UI-01`, `ACC-UI-02` |
| `src/screens/notifications/notifications.test.tsx` | 295 | `ACC-TEST-01` |
| `src/screens/not-found/index.tsx` | 22 | `ACC-UI-01` |
| `src/screens/not-found/not-found.test.tsx` | 19 | OK |
| `src/screens/route-error/index.tsx` | 7 | OK |
| `src/screens/route-error/route-error.test.tsx` | 17 | OK |
