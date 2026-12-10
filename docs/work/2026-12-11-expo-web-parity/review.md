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
