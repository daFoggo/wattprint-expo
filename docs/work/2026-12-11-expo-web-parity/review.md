# Review

Base `f118161`. R1 snapshot `d66f4a9`, R2 snapshot `d2c54be`. Ngân sách 3 vòng, dùng 2. Thay đổi chỉ là tài liệu.

## R1 (full, Opus): must=2 should=2 minor=5, sửa trong một lượt

| # | Phát hiện | Sửa |
| --- | --- | --- |
| 1 | Sai endpoint `/energy/expected`, đúng là `GET /expected` | spec §4 |
| 2 | Ẩn mọi nút ghi với khách demo là quá tay | Chỉ ẩn route `WritableMembership` (spec §2, plan) |
| 3 | SSE, âm thanh không đi qua được `createApiClient` hiện tại | Thêm chế độ stream và body thô ở GĐ 0 |
| 4 | Thiếu 2 khả năng Wappi trong bảng parity | spec §4, plan GĐ 6 |
| 5-8 | `onResponse` đã có; field là `kind`; 7 chủ đề gợi ý; dòng "cần kiểm" thành "chưa" | spec, plan |
| 9 | Sửa `docs/writing-standard.md` không thuộc việc này | Commit riêng |

## R2 (scoped, Sonnet): ship, must=0 should=0 minor=0

## Verify

| Lệnh | Kết quả |
| --- | --- |
| `pnpm format:check && pnpm check` | Xanh trước các sửa R1: 102 suite, 793 test |
| `pnpm exec jest scripts/docs-links.test.ts`, `pnpm format:check` | Xanh sau các sửa R1: 98 test |

---

# Review GĐ 1, 2, 4 (Tiền, Thiết bị, Thống kê)

Base `036ed65`. Snapshot sau R1 `3179bd2`, sau R2 `cee6eff`. Ngân sách 3 vòng.

| Vòng | Kết quả | Sửa |
| --- | --- | --- |
| R1 (full, Opus) | Thống kê must=2 should=4; Thiết bị must=1 should=2; Tiền must=1 should=3 | Một lượt cho từng giai đoạn; gộp fetch hoá đơn về `features/billing` |
| R2 (scoped, Opus) | Mọi mục đã sửa; mới should=1 (test biểu đồ cộng dồn dùng dữ liệu app không bao giờ tạo ra) | Test dùng `buildDailySeries` thật, bỏ nhánh trống không tới được |
| R3 (scoped, Sonnet) | ship, minor=1: thẻ cộng dồn trống khi số đo còn cache từ kỳ trước | Ẩn cả thẻ, thêm test |

Ruling: giữ biểu đồ cộng dồn vẽ từ số đo thật, không quay về chỉ sửa nhãn (bản cũ nội suy số liệu không có) — sai thì
tốn thêm hai request ở màn Dự kiến cuối kỳ. Ngày thiếu số đo tính 0 kWh, giống web và tab Thống kê.

Ruling: thiết bị chưa ghép (`on = null`) không làm cả nhà thành "daily" — nhà "daily" đã có `home.detail` báo.

Verify: `pnpm format:check && pnpm check` trên cây cuối (số liệu ở commit). Chưa kiểm trên emulator và điện thoại.
