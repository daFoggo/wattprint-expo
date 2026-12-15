---
version: alpha
name: WattPrint
description: Hệ thống thiết kế cho app WattPrint (Expo, Android trước). Theo dõi điện trong nhà, kiểu Sense, nói tiếng Việt.
---

# WattPrint Design System

Đây là bản design system duy nhất của app mobile. Tên file trần tính từ thư mục chứa file này; đường dẫn `src/` và `assets/` tính từ gốc repo `wattprint-expo`:

- `DESIGN.md` (file này) là nguồn chuẩn: giá trị token và lý do đằng sau chúng.
- `tokens.css` là cùng các giá trị đó viết thành CSS variable (bộ ba RGB, class `.light` / `.dark`), tên trùng `src/global.css`.
- `@gallery.html` là sticker sheet: mỗi token và component được vẽ ra ở cả hai theme. CSS của component nằm ở `components.css`, chart ở `charts.js`.
- `@index.html` là mock các màn hoàn chỉnh trong khung Pixel 9, dựng từ cùng CSS đó. Hình Wappi trong mock do `wappi-render.mjs` sinh; `wappi-idle.png` là avatar tab Wappi, bản sao của `assets/images/wappi-idle.png`.
- `research/` giữ ghi chú nghiên cứu đã dẫn tới các quyết định ở đây.

Đổi một giá trị thì sửa ở đây trước, rồi `tokens.css`, rồi app. Kiểm tra bằng `npx -p @google/design.md designmd lint DESIGN.md`.

## Overview

Hình dung **mặt đồng hồ điện tử gắn trong một app ghi chú yên tĩnh**. Người dùng là chủ hộ ở Việt Nam, mở app vài giây để biết hôm nay tốn bao nhiêu và vì sao. Câu trả lời là một con số lớn, một câu giải thích, một hình. Không phải bảng điều khiển của kỹ sư.

Màn hình ít chữ, mỗi màn một hình chính. Nền xám rất nhạt, card trắng phẳng, màu emerald của thương hiệu chỉ xuất hiện ở chỗ cần mắt nhìn vào. Số liệu đọc như mặt đồng hồ: chữ số đơn cách, thẳng cột. Wappi, trợ lý trong app, chào bằng một dòng chữ có chân, như một lời viết tay giữa giao diện máy.

Chạy trên Android (Material 3 cho control), bố cục học từ iOS: tiêu đề lớn, nhóm danh sách bo tròn, sheet từ dưới lên.

## Colors

Năm dải màu, bước 100 → 900. Mỗi bước giữ một việc ở cả hai theme: 100 nền trang, 200 bề mặt, 300 fill, 400 viền, 500 khối đặc (màu thương hiệu), 600 khối đang bấm, 700 chữ trên bề mặt (đạt 4.5:1), 800 chữ đậm, 900 chữ chính. Theme tối có dải riêng, 100 là bước tối nhất, nên đổi theme thì một bước vẫn giữ việc của nó.

- **Emerald** {colors.primary} là màu thương hiệu (logo, icon app); trong giao diện là {colors.light.primary-500}, dùng cho khối: cột chart, thanh tiến độ, chấm đang chọn. Không dùng cho chữ vì chỉ đạt 3:1.
- **Emerald đậm** {colors.light.primary-700} (`primary-strong`) dùng cho chữ thương hiệu và nút Primary. Đây là màu duy nhất của nút chính.
- **Xám ánh xanh** (`neutral`) làm mọi thứ còn lại: nền trang {colors.light.neutral-200}, card trắng {colors.light.neutral-100}, chữ {colors.light.neutral-900}.
- **Xanh lưới** {colors.light.blue-500} chỉ điện lấy từ lưới. Tile thiết bị dùng màu trung tính, thiết bị đang chạy tô đặc `primary-strong`. Số chính của mỗi màn (`number-xl`) dùng `primary-strong`.
- **Cam** chỉ dùng cho cảnh báo: {colors.light.orange-600} cho nền và cột, {colors.light.orange-700} cho chữ.
- **Đỏ** {colors.light.red-500} chỉ dùng cho lỗi và hành động xoá. Trong danh sách mà dòng nào cũng xoá được thì icon xoá và nút "xoá tất cả" để màu trung tính; đỏ chỉ ở nút xác nhận trong hộp thoại hỏi lại, để màn không ngập đỏ.

Component chỉ đọc role (`card`, `primary-strong`, `muted-foreground`), không bao giờ đọc thẳng một bước palette. Role của theme tối có cùng tên dưới `colors.dark`.

```yaml
colors:
  primary: "#0A9B54"   # brand emerald, theme-agnostic: logo, app icon, splash
  light:
    neutral-100: "#FFFFFF"
    neutral-200: "#F4F4F4"
    neutral-300: "#ECEEED"
    neutral-400: "#E0E3E1"
    neutral-500: "#868D89"
    neutral-600: "#7B827E"
    neutral-700: "#656C68"
    neutral-800: "#3A4641"
    neutral-900: "#0E2019"
    primary-100: "#F9FEFA"
    primary-200: "#F1FCF4"
    primary-300: "#E2F7E8"
    primary-400: "#B8E4C4"
    primary-500: "#0A9B54"
    primary-600: "#0F904E"
    primary-700: "#067A46"
    primary-800: "#0A502F"
    primary-900: "#0E2618"
    blue-100: "#FBFDFF"
    blue-200: "#F6F9FF"
    blue-300: "#EBF3FF"
    blue-400: "#CADCFA"
    blue-500: "#658ED0"
    blue-600: "#5D82BD"
    blue-700: "#4E6B98"
    blue-800: "#344764"
    blue-900: "#1A222F"
    orange-100: "#FFF7ED"
    orange-200: "#FFEDD5"
    orange-300: "#FED7AA"
    orange-400: "#FDBA74"
    orange-500: "#FB923C"
    orange-600: "#EA580C"
    orange-700: "#B93A05"
    orange-800: "#7C2D12"
    orange-900: "#431407"
    red-100: "#FFFBFA"
    red-200: "#FFF5F3"
    red-300: "#FFE8E4"
    red-400: "#FFBEB4"
    red-500: "#C8281E"
    red-600: "#B5291F"
    red-700: "#91261D"
    red-800: "#5E1B14"
    red-900: "#2B0F0B"
    white: "#FFFFFF"
    black: "#000000"
    on-primary: "#FFFFFF"
    background: "{colors.light.neutral-200}"
    card: "{colors.light.neutral-100}"
    popover: "{colors.light.neutral-100}"
    muted: "{colors.light.neutral-300}"
    secondary: "{colors.light.neutral-300}"
    accent: "{colors.light.neutral-300}"
    foreground: "{colors.light.neutral-900}"
    card-foreground: "{colors.light.neutral-900}"
    popover-foreground: "{colors.light.neutral-900}"
    secondary-foreground: "{colors.light.neutral-900}"
    accent-foreground: "{colors.light.neutral-900}"
    muted-foreground: "{colors.light.neutral-700}"
    border: "{colors.light.neutral-400}"
    input: "{colors.light.neutral-500}"
    neutral: "{colors.light.neutral-500}"
    ring: "{colors.light.primary-700}"
    switch-thumb: "{colors.light.white}"
    overlay: "{colors.light.black}"
    primary: "{colors.light.primary-500}"
    primary-strong: "{colors.light.primary-700}"
    primary-foreground: "{colors.light.on-primary}"
    destructive: "{colors.light.red-500}"
    destructive-foreground: "{colors.light.white}"
    warning: "{colors.light.orange-600}"
    warning-strong: "{colors.light.orange-700}"
    grid: "{colors.light.blue-500}"
    chart-1: "{colors.light.primary-700}"
    chart-2: "{colors.light.primary-500}"
    chart-3: "{colors.light.blue-500}"
    chart-4: "{colors.light.neutral-500}"
  dark:
    neutral-100: "#0F1412"
    neutral-200: "#181F1C"
    neutral-300: "#222B27"
    neutral-400: "#2C3631"
    neutral-500: "#6E7571"
    neutral-600: "#767E7A"
    neutral-700: "#8E9893"
    neutral-800: "#C0C7C3"
    neutral-900: "#F2F5F3"
    primary-100: "#09150D"
    primary-200: "#0C1B11"
    primary-300: "#122719"
    primary-400: "#1C472D"
    primary-500: "#16A05A"
    primary-600: "#18AD63"
    primary-700: "#2BD47D"
    primary-800: "#7DE7AD"
    primary-900: "#CFFADC"
    blue-100: "#0D0F14"
    blue-200: "#12151A"
    blue-300: "#1A1E26"
    blue-400: "#303846"
    blue-500: "#677CA0"
    blue-600: "#7087B0"
    blue-700: "#8BAAE0"
    blue-800: "#B6CBF0"
    blue-900: "#E1ECFF"
    orange-100: "#21120A"
    orange-200: "#2B170B"
    orange-300: "#3D200E"
    orange-400: "#6B3411"
    orange-500: "#EA7A2A"
    orange-600: "#FB923C"
    orange-700: "#FB923C"
    orange-800: "#FDC79A"
    orange-900: "#FFF0E2"
    red-100: "#160C0B"
    red-200: "#1D100F"
    red-300: "#2B1817"
    red-400: "#4F2D29"
    red-500: "#B65D56"
    red-600: "#C7645C"
    red-700: "#FF7A70"
    red-800: "#FFAFA8"
    red-900: "#FFE4E0"
    on-primary: "#04210F"
    white: "#FFFFFF"
    black: "#000000"
    background: "{colors.dark.neutral-100}"
    card: "{colors.dark.neutral-200}"
    popover: "{colors.dark.neutral-200}"
    muted: "{colors.dark.neutral-300}"
    secondary: "{colors.dark.neutral-300}"
    accent: "{colors.dark.neutral-300}"
    foreground: "{colors.dark.neutral-900}"
    card-foreground: "{colors.dark.neutral-900}"
    popover-foreground: "{colors.dark.neutral-900}"
    secondary-foreground: "{colors.dark.neutral-900}"
    accent-foreground: "{colors.dark.neutral-900}"
    muted-foreground: "{colors.dark.neutral-700}"
    border: "{colors.dark.neutral-400}"
    input: "{colors.dark.neutral-500}"
    neutral: "{colors.dark.neutral-500}"
    ring: "{colors.dark.primary-700}"
    switch-thumb: "{colors.dark.white}"
    overlay: "{colors.dark.black}"
    primary: "{colors.dark.primary-500}"
    primary-strong: "{colors.dark.primary-700}"
    primary-foreground: "{colors.dark.on-primary}"
    destructive: "{colors.dark.red-700}"
    destructive-foreground: "{colors.dark.white}"
    warning: "{colors.dark.orange-600}"
    warning-strong: "{colors.dark.orange-700}"
    grid: "{colors.dark.blue-700}"
    chart-1: "{colors.dark.primary-700}"
    chart-2: "{colors.dark.primary-500}"
    chart-3: "{colors.dark.blue-700}"
    chart-4: "{colors.dark.neutral-500}"
```

## Typography

Một họ chữ cho toàn app: Allo, đủ dấu tiếng Việt.

- **Allo** cho mọi chữ và số của giao diện (opsz 14, roundness 50, đóng gói 400–700). Số cần thẳng cột dùng `tabular-nums`. Tiêu đề Bold, siết khoảng cách chữ -0.025em; thân bài Regular 16/24. Chữ nhỏ cần nhấn dùng 600; 700 chỉ cho tiêu đề và số lớn (`src/components/ui/skin/text.ts` tự hạ `bold` cỡ ≤16 xuống 600).
- Chiều cao dòng của cỡ 24 trở lên ít nhất 1,35 lần cỡ chữ: tiếng Việt chồng dấu trên và dưới, thấp hơn là Android cắt mất (`src/global.css`).
- Không dùng font mono: cùng một loại số thì cùng một kiểu chữ ở mọi nơi.
- Không dùng font serif. Lời chào của Wappi là Allo Bold cỡ 30.

Thang cỡ là các bước Tailwind v4 mà app đang dùng: 12, 14, 16, 18, 24, 30, 36. Chỉ có một breakpoint là điện thoại 360–430 dp.

```yaml
typography:
  heading-1:
    fontFamily: Allo
    fontSize: 36px
    fontWeight: 700
    lineHeight: 50px
    letterSpacing: -0.025em
  heading-2:
    fontFamily: Allo
    fontSize: 30px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.025em
  heading-3:
    fontFamily: Allo
    fontSize: 24px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.025em
  subtitle-1:
    fontFamily: Allo
    fontSize: 18px
    fontWeight: 600
    lineHeight: 28px
  subtitle-2:
    fontFamily: Allo
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body-1:
    fontFamily: Allo
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  body-2:
    fontFamily: Allo
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-2-strong:
    fontFamily: Allo
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  overline:
    fontFamily: Allo
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.05em
  caption:
    fontFamily: Allo
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  greeting:
    fontFamily: Allo
    fontSize: 30px
    fontWeight: 700
    lineHeight: 42px
  number-xl:
    fontFamily: Allo
    fontSize: 36px
    fontWeight: 600
    lineHeight: 50px
    letterSpacing: -0.02em
    fontFeature: '"tnum" 1'
  number-l:
    fontFamily: Allo
    fontSize: 24px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.02em
    fontFeature: '"tnum" 1'
  number-m:
    fontFamily: Allo
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    fontFeature: '"tnum" 1'
  number-s:
    fontFamily: Allo
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    fontFeature: '"tnum" 1'
```

## Layout

Lưới 4 cột co giãn theo bề rộng điện thoại: lề 16, gutter 12. Chữ hero lùi vào 20 để thở hơn card. Mọi kích thước và khoảng cách là bội số của 4.

Một màn tab xếp từ trên xuống: status bar 24, header 56, vùng nội dung cuộn; tab bar nổi đè lên nội dung, nội dung chừa 84 ở cuối (52 + 16 + đáy).

Một nhịp cho mọi màn (`src/components/layout/spacing.ts`, test chặn trong `tests/guards/design-guard.test.ts`): **giữa các nhóm 24**, **trong một nhóm 8** (nhãn và danh sách của nó, các dòng rời), **đệm card 16**, các phần trong card 12, lề màn 16. Sheet và form: các trường cách nhau 16. Một nhóm là một card, một danh sách kèm nhãn, hoặc một cụm điều hướng; không lồng card trong card. Chỉ dùng bội số của 4 (không 2, 6, 10, 14, 20, 40). Vùng chạm nhỏ nhất là 48 dù phần nhìn thấy nhỏ hơn (chip 36, avatar 40).

```yaml
spacing:
  columns: 4
  margin: 16px
  margin-hero: 20px
  gutter: 12px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  touch: 48px
  status-bar: 24px
  header: 56px
  tab-bar: 52px
```

## Elevation & Depth

Phân tầng bằng màu, không bằng bóng. Nền trang xám {colors.light.background}, card trắng {colors.light.card} nằm trên đó, không viền, không bóng. Theme tối đảo lại: trang là bước tối nhất, card sáng hơn một bước.

Chỉ lớp nổi mới có bóng: sheet, dialog, tooltip, snackbar. Tab bar là lớp nổi thật: capsule card có bóng, không glass, phía sau không vẽ gì, nội dung cuộn thấy được dưới và quanh thanh. Bóng là `0 8px 24px` đen 12%. Sau sheet và dialog có scrim đen 50%.

## Shapes

Bo tròn mềm và đều. Card và sheet bo 24 để thành khối rõ trên nền xám. Nút bo tròn hẳn (pill), ô nhập bo 16 theo `rounded-2xl` của gluestack trong app. Chip, segmented control, nút icon tròn và avatar bo tròn hẳn. Cột chart và đoạn stack bar là pill.

```yaml
rounded:
  s: 8px
  m: 12px
  l: 16px
  xl: 24px
  full: 9999px
```

## Iconography

Material Symbols Outlined, weight 400, qua `expo-symbols` trên Android. Cỡ 20 trong ô nhập và banner, 24 là mặc định, 40 cho tile thiết bị lớn và trạng thái trống. Tab đang chọn dùng bản tô đầy. Tile thiết bị: đang tắt là nền đặc `muted` với icon màu `accent-foreground`, đang bật là `primary-strong` đặc. Không dùng tile trong suốt: đặt trên nền màu khác thì icon bị đục. Danh sách icon đang dùng: `@gallery.html#iconography`.

## Motion & Micro-interaction

Chuyển động nhanh và kín đáo. Bấm và bật/tắt phản hồi trong 150 ms. Sheet trượt lên trong 300 ms với đường cong giảm tốc, trượt xuống trong 200 ms với đường cong tăng tốc. Dialog mờ dần trong 200 ms. Không có gì lặp lại, nảy hay chuyển động chỉ để trang trí. Chỉ animate `transform` và `opacity`. Khi máy bật giảm chuyển động thì mọi thời lượng về 0.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.05, 0.7, 0.1, 1)
  surface-exit:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  fade:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Giọng:** bình tĩnh, ngắn, như người nhà nói. Không dấu chấm than, không từ quảng cáo, không thuật ngữ kỹ thuật khi có từ thường.
- **Viết hoa:** chỉ viết hoa chữ đầu câu, cho mọi tiêu đề, nút, nhãn. Không in hoa bằng CSS: tiêu đề card (`EyebrowCard`) là 18/600 màu `primary-strong`, nhãn trên danh sách (`SectionLabel`) là 14/600 màu `muted-foreground`, badge 14/600 (chủ project chốt 2026-12-11: chữ hoa nhỏ trông bé và xấu). Token `overline` không còn dùng trong app.
- **Thuật ngữ:** "nhà" (không dùng "hộ", "căn hộ"), "thiết bị", "tiền điện", "bậc" (bậc giá EVN), "Wappi" (không dùng "trợ lý AI", "bot").
- **Nhãn nút:** động từ cộng kết quả: "Thêm thiết bị", "Rời nhà". Không dùng "OK", "Gửi".
- **Trạng thái trống, lỗi:** một icon, một câu nói chuyện gì xảy ra, một nút để làm tiếp. Lỗi nói cái gì hỏng và nên làm gì.
- **Số và đơn vị:** kiểu Việt Nam: chấm phân nghìn, phẩy thập phân (1.284.000 đ, 12,6 kWh). Có một dấu cách trước đơn vị. Số ước tính có dấu "~" phía trước và nét đứt trên chart. Tiền lớn rút gọn thành "1,28 tr". Giờ viết 24h (10:42).

## Components

Mọi component được vẽ với đủ trạng thái (Default, Pressed, Focus, Disabled) trong `@gallery.html`. Bấm thì nền thành `/90`, focus có viền `ring` 2 px cách 2 px, disabled là opacity 40%. Component token bên dưới lấy theme sáng; theme tối dùng cùng tên role dưới `colors.dark`.

- **Buttons** → `@gallery.html#buttons`: `button-primary`, `button-secondary`, `button-outline`, `button-ghost`, `button-link`, `button-destructive`, `button-icon`. Mỗi màn có một nút Primary. Nút xoá luôn đứng cuối và luôn hỏi lại.
- **Control** → `@gallery.html#control`: `switch`, `segmented`, `chip`, `chip-selected`. Đổi khoảng thời gian bằng segmented, không bằng dropdown.
- **Selection** → `@gallery.html#control`: `choice`, `radio`, `pick`, `slider`. Đang chọn = nền tint primary + dấu check, không bao giờ dùng viền.
- **Navigation** → `@gallery.html#navigation`: `tab-bar`, `tab-active`, `header`. Tab bar theo tỉ lệ iOS 26: capsule nổi 296 × 52 ở giữa màn, cách đáy `max(safe area, 16)`, chỉ có icon 24 (tên tab nằm trong `aria-label`); mỗi tab chạm đủ cao 52. Icon chưa chọn là nét màu `foreground`; tab đang chọn tô đặc trên capsule `muted` 58 × 40, dẹt chứ không tròn. Năm tab, Wappi ở giữa: Đang dùng, Thống kê, Wappi, Tiền điện, Thiết bị; tab Wappi là avatar Wappi (PNG màu gốc), mặt cao khoảng 22 cho ngang các icon. Thanh giữ nguyên khi cuộn, không thu nhỏ; ẩn khi bàn phím mở. iOS dùng tab bar hệ thống, Android dùng thanh này (`src/screens/layout/floating-tab-bar.tsx`).
- **Forms** → `@gallery.html#forms`: `input`, `input-focus`, `input-error`, `composer`. Chọn một trong nhiều thì mở sheet.
- **Cards** → `@gallery.html#cards`: `card`, `card-stat`. Mỗi card một ý, một hình.
- **Lists** → `@gallery.html#lists`: `list-row`, `list-row-tall`, `device-tile`. Danh sách thay cho bảng trên mobile.
- **Sheets & dialogs** → `@gallery.html#sheets`: `sheet`, `dialog`, `tooltip`. Sheet cho lựa chọn ngắn, dialog chỉ để hỏi lại việc không hoàn tác được.
- **Banners & messaging** → `@gallery.html#banners`: `banner-info`, `banner-success`, `banner-warning`, `banner-error`, `snackbar`, `bubble-user`, `bubble-wappi`, `wappi-greeting`.
- **Charts** → `@gallery.html#charts`: `chart-bar`, `chart-bar-selected`, `chart-over-target`, `chart-callout`, `chart-forecast`, `chart-axis`. Cột pill xám nhạt, cột đang chọn primary kèm nhãn số đảo màu, cột vượt mục tiêu cam (`warning`), mục tiêu là nét đứt. Đường thực tế liền, có vùng gradient bên dưới và chấm halo ở "hôm nay"; dự kiến nét đứt 5/5, quạt tint 14% là khoảng sai số, xám là kỳ trước. Lưới chấm, trục Allo 11. Vẽ cột bằng `barChart()` trong `charts.js`. Con số lớn luôn đứng trên chart.
- **Đang dùng** → số lớn trên đầu ("Hôm nay đã dùng" + `number-xl`), khối thiết bị, card kế hoạch, một lối vào cảnh báo (không có nút sang Thống kê: đã có tab), rồi "24 giờ qua". Khối thiết bị là các ô vuông chữ nhật to đúng theo phần chiếm (treemap bằng `View` định vị theo %, `src/screens/now/share-geometry.ts`): ô ghi phần trăm, tên, kWh; thiết bị dưới 6% gộp vào "Còn lại", mỗi lát cắt ít nhất một phần tư để ô luôn đọc được; ô nhỏ nhất vẫn được dàn ít nhất 10% diện tích để còn đọc được tên (số ghi là số thật), ô thấp bỏ dòng kWh; độ đậm xanh giảm theo thứ hạng; không icon, không dòng chú thích; chỉ khi hôm nay chưa có số mới ghi "7 ngày qua" (`src/screens/now/components/device-mix.tsx`).
- **Wappi** động ở mọi nơi trừ tab bar: cùng file nhân vật và engine với web, `live` thì cử động liên tục, còn lại đứng yên sau 3 giây; giảm chuyển động thì một mặt tĩnh.
- **Devices** → `@gallery.html#devices`: khung Pixel 9 (màn 376 × 844, CSS riêng `.device.pixel9`) và iPhone 14 Pro (390 × 830) từ devices.css (MIT, `vendor/devices-css`). Màn hoàn chỉnh dựng trong khung này, Pixel trước. Trong khung: status bar, header, nội dung, tab bar chừa 24 px cho thanh cử chỉ.

```yaml
components:
  button-primary:
    backgroundColor: "{colors.light.primary-strong}"
    textColor: "{colors.light.primary-foreground}"
    typography: "{typography.subtitle-2}"
    rounded: "{rounded.full}"
    height: 40px
    padding: 16px
  button-secondary:
    backgroundColor: "{colors.light.secondary}"
    textColor: "{colors.light.secondary-foreground}"
    typography: "{typography.subtitle-2}"
    rounded: "{rounded.full}"
    height: 40px
    padding: 16px
  button-outline:
    backgroundColor: "{colors.light.background}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.subtitle-2}"
    rounded: "{rounded.full}"
    height: 40px
  button-outline-pressed:
    backgroundColor: "{colors.light.accent}"
  button-ghost:
    textColor: "{colors.light.foreground}"
    typography: "{typography.subtitle-2}"
    height: 48px
  button-link:
    textColor: "{colors.light.primary-strong}"
    typography: "{typography.subtitle-2}"
    height: 48px
  button-destructive:
    backgroundColor: "{colors.light.destructive}"
    textColor: "{colors.light.destructive-foreground}"
    typography: "{typography.subtitle-2}"
    rounded: "{rounded.full}"
    height: 40px
  button-icon:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.foreground}"
    rounded: "{rounded.full}"
    size: 48px
  button-icon-pressed:
    backgroundColor: "{colors.light.muted}"
  switch:
    backgroundColor: "{colors.light.input}"
    rounded: "{rounded.full}"
    width: 52px
    height: 32px
  switch-on:
    backgroundColor: "{colors.light.primary-strong}"
  segmented:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.muted-foreground}"
    typography: "{typography.body-2-strong}"
    rounded: "{rounded.full}"
    height: 40px
  segmented-selected:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.foreground}"
  chip:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.body-2-strong}"
    rounded: "{rounded.full}"
    height: 36px
  chip-selected:
    textColor: "{colors.light.primary-strong}"
  tab-bar:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.foreground}"
    rounded: "{rounded.full}"
    width: 296px
    height: 52px
  tab-active:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.foreground}"
    rounded: "{rounded.full}"
    height: 40px
  header:
    backgroundColor: "{colors.light.background}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.heading-2}"
    height: 56px
  input:
    backgroundColor: "{colors.light.secondary}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.body-1}"
    rounded: "{rounded.l}"
    height: 48px
  input-focus:
    backgroundColor: "{colors.light.secondary}"
  input-error:
    textColor: "{colors.light.destructive}"
  composer:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.body-1}"
    rounded: "{rounded.full}"
    height: 40px
  card:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.card-foreground}"
    rounded: "{rounded.xl}"
    padding: 16px
  card-stat:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.card-foreground}"
    typography: "{typography.number-l}"
    rounded: "{rounded.xl}"
    padding: 16px
  list-row:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.subtitle-2}"
    height: 56px
    padding: 16px
  list-row-pressed:
    backgroundColor: "{colors.light.accent}"
  list-row-tall:
    backgroundColor: "{colors.light.card}"
    typography: "{typography.number-m}"
    height: 64px
  device-tile:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.foreground}"
    rounded: "{rounded.l}"
    size: 48px
  sheet:
    backgroundColor: "{colors.light.popover}"
    textColor: "{colors.light.popover-foreground}"
    typography: "{typography.subtitle-1}"
    rounded: "{rounded.xl}"
  dialog:
    backgroundColor: "{colors.light.popover}"
    textColor: "{colors.light.popover-foreground}"
    rounded: 28px
    padding: 24px
    width: 320px
  tooltip:
    backgroundColor: "{colors.light.foreground}"
    textColor: "{colors.light.background}"
    typography: "{typography.number-s}"
    rounded: "{rounded.m}"
    padding: 12px
  banner-info:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.body-2}"
    rounded: "{rounded.l}"
  banner-success:
    textColor: "{colors.light.primary-strong}"
    rounded: "{rounded.l}"
  banner-warning:
    textColor: "{colors.light.warning-strong}"
    rounded: "{rounded.l}"
  banner-error:
    backgroundColor: "{colors.light.destructive}"
    textColor: "{colors.light.destructive-foreground}"
    rounded: "{rounded.l}"
  snackbar:
    backgroundColor: "{colors.light.foreground}"
    textColor: "{colors.light.background}"
    typography: "{typography.body-2}"
    rounded: "{rounded.m}"
  bubble-user:
    backgroundColor: "{colors.light.primary-strong}"
    textColor: "{colors.light.primary-foreground}"
    typography: "{typography.body-1}"
    rounded: 20px
  bubble-wappi:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.card-foreground}"
    typography: "{typography.body-1}"
    rounded: 20px
  wappi-greeting:
    textColor: "{colors.light.foreground}"
    typography: "{typography.greeting}"
  chart-bar:
    backgroundColor: "{colors.light.muted}"
    rounded: "{rounded.full}"
  chart-bar-selected:
    backgroundColor: "{colors.light.primary}"
  chart-over-target:
    backgroundColor: "{colors.light.warning}"
  chart-callout:
    backgroundColor: "{colors.light.foreground}"
    textColor: "{colors.light.background}"
    typography: "{typography.number-s}"
    rounded: "{rounded.full}"
  chart-forecast:
    backgroundColor: "{colors.light.primary}"
  chart-axis:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.muted-foreground}"
    typography: "{typography.number-s}"
```

## Do's and Don'ts

- **Do** đặt một con số lớn (`number-xl`) lên đầu màn, rồi mới tới chart.
- **Do** dùng Allo cho mọi số; cột số thêm `tabular-nums`.
- **Do** dùng nét đứt và dấu "~" cho mọi giá trị ước tính hoặc dự kiến.
- **Don't** thêm font thứ ba; serif đã bỏ.
- **Don't** thêm viền hoặc bóng cho card. Nền xám đã tách card ra.
- **Don't** tô chữ bằng `primary` {colors.light.primary-500}; chữ thương hiệu là `primary-strong`.
- **Don't** đặt hai nút Primary trên một màn, hoặc nút xoá ở giữa các hành động khác.
- **Don't** dùng dropdown; đổi khoảng thời gian bằng segmented, lựa chọn dài bằng sheet.
- **Don't** đưa glow, glass hay ảnh minh hoạ vào màn hình số liệu. Gradient chỉ dùng cho vùng tô dưới đường chart.
