# Spec: chuẩn codebase Expo

Record: none. Intent: `intent.md`. Hiện trạng: `audit-architecture.md`, `audit-shared.md`, `audit-screens-data.md`,
`audit-screens-account.md`. ID phát hiện có tiền tố theo báo cáo: A (architecture), S (shared), D (screens-data), C
(screens-account). Duyệt: theo uỷ quyền trong `intent.md`. Viết thẳng, không qua brainstorming vì chủ project đã uỷ
quyền không hỏi.

## 1. Nguyên nhân gốc

1. Lint chỉ chặn feature với feature. `src/screens` import chéo tự do (11 chỗ).
2. Không có quy ước file trong `screens/<area>`: màn hình, sheet, icon, helper, test cùng một cấp.
3. Không giới hạn kích thước: 18 file `.tsx` trên 300 dòng, lớn nhất 819.
4. `components`, `lib`, gốc feature để phẳng.
5. Không có primitive chung cho sheet, icon bọc Uniwind, giờ Việt Nam, format: code bị chép lại.
6. Docs mô tả cấu trúc không tồn tại, nên mỗi phiên làm một kiểu.

## 2. Chuẩn đích

```
src/
  app/                        route: đọc tham số, render đúng một màn
  screens/<area>/             chỉ *-screen.tsx và test ở cấp này
  screens/<area>/components/  mảnh chỉ khu này dùng (kèm hook, helper của khu: <area>/*.ts)
  shell/                      phần ghép nhiều feature, từ hai khu trở lên hoặc layout dùng
  features/<name>/            api, schemas, queries, hooks/, components/, logic thuần
  components/{layout,charts,shared,states,ui}/
  lib/  lib/auth/  hooks/  stores/  i18n/  skin/
tests/{guards,routes}/        guard của cả repo, test route
```

Chiều phụ thuộc: `app → screens → shell → features → components → lib`. Không chiều ngược; `screens/<a>` không import
`screens/<b>`; feature không import feature.

Luật máy kiểm (lỗi, không phải cảnh báo): R1 đến R13 ở mục 5 của `audit-architecture.md`, với hai chỉnh: thư mục ghép
chung là `src/shell` (không phải `screens/shared`), và R11 là tối đa **300** dòng mỗi `.tsx` (bỏ dòng trống và
comment; trừ `components/ui` và test).

Phần của chuẩn Next.js áp dụng: bảng ở mục 3 của `audit-architecture.md`. Vercel: composition patterns áp dụng toàn bộ;
React Native skills áp dụng; React best practices chỉ phần client (bỏ `server-*`, `rendering-*` của trình duyệt).

## 3. Phán quyết khi các báo cáo khác nhau hoặc bị từ chối

| Đề xuất | Quyết | Lý do, giá phải trả nếu sai |
| --- | --- | --- |
| Đổi sheet thêm cảnh báo thành route mới (D ARCH-01) | Không; chuyển sheet vào `shell/` | Đổi hành vi điều hướng. Sai: phải làm sau |
| Tách `screens/shared` | Đổi thành `src/shell` | Tên nói đúng tầng, `screens/` chỉ còn các khu màn |
| Adapter chart để math không import type của `components` (S ARCH-05) | Không | Chỉ import type, chiều hợp lệ |
| Feature không được gọi snackbar (S ARCH-07) | Không | Store toàn cục là đúng mục đích |
| Bỏ `href` khỏi `EyebrowCard`, `WidgetView` (S ARCH-04) | Không | Typed route là API của Expo Router; web cũng dùng `Link` trong component |
| Bỏ mọi prop boolean (D COMP-01) | Chỉ prop đổi bố cục/chế độ; prop trạng thái (`loading`, `pending`, `failed`, `online`) giữ | `docs/components.md` mục 3 cho phép. Sai: vài component còn nhiều prop |
| Gộp `stats` vào `energy` (A ARCH-06) | Làm | Hai feature đang gọi cùng endpoint |

Mọi phát hiện còn lại đều làm, kể cả MINOR.

## 4. Không đổi hành vi

Trừ các sửa lỗi sau, mỗi cái có test đỏ trước: nháp Wappi bị giữ sau đăng xuất (A ARCH-05); `−0%` ở hai bản
`formatSignedPercent` (D DUP); lỗi `FlashList`/memo mà audit nêu (D PERF); khác biệt validate email giữa hai màn (C
LOGIC-01). Giao diện giữ nguyên.

## Areas of concern

- Đổi chỗ `src/lib/auth-*` và `session.ts` là đường rủi ro: `riskyPaths` và `.claude/rules/auth.md` phải đổi cùng commit.
- `jest.mock` dùng chuỗi đường dẫn, TypeScript không bắt được: chạy cả bộ test sau mỗi lần dời.
- Gộp `stats` vào `energy` đổi cache key: phải rà invalidate (đổi nhà, xoá lịch sử) và prefetch tab.
- Tách `wappi/workspace.tsx` và `voice.tsx` đụng audio, SSE, abort: hành vi huỷ phải giữ nguyên.
