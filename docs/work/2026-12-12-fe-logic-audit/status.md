# Trạng thái (đọc đầu tiên sau compact)

Cách làm: `D:\Dev_Projects\project-wattprint\CLAUDE.md` (sdlc + ponytail + superpowers + Orca worker, tự chủ, không debt,
commit local theo giai đoạn, không push). Chủ project (2026-12-12): làm tự động đến khi xong hết, không để debt.

Mục tiêu:
1. Audit logic FE app so với web (5 vùng) rồi sửa hết MUST/SHOULD/MINOR. Lane L (đụng tiền).
2. Nghiên cứu + áp dụng: hiệu năng (perf), animation/chuyển màn/tab bar mượt (anim), nâng cấp UI + header chuông/avatar (ui).
   Ghi chú chủ project: tab bar không có animation, vào trang không mượt; chuông + avatar sát nhau, xấu.
3. Thiết bị: emulator-5554 (Medium_Phone_API_37.0, chủ project đổi 2026-12-12), Metro 11094, deep link 10.0.2.2:11094, khách nhà mẫu REFIT House 2.

Worker (Orca run `run_b4554780600a`, codex gpt-6.2-sol high, chỉ đọc):

| Vùng | Dispatch | Trạng thái |
| --- | --- | --- |
| money | ctx_a1f8ed2ee8fb | xong: 7 MUST, 11 SHOULD, 2 MINOR |
| copilot | ctx_374283719acc | xong: 2 MUST, 12 SHOULD, 5 MINOR |
| energy | ctx_02adb64ba3a9 | xong: 6 MUST, 12 SHOULD, 2 MINOR |
| insight | ctx_bea19db9a66f | xong: 3 MUST, 20 SHOULD, 5 MINOR |
| platform | ctx_ba38a7582ce7 | xong: 2 MUST, 10 SHOULD, 5 MINOR |
| perf | ctx_c71a88b3a60c | đang chạy |
| anim | ctx_d13cde2417b6 | đang chạy |
| ui (claude opus) | ctx_5712bd441a9e | đang chạy |

Tiếp theo: đủ báo cáo -> tự kiểm MUST bằng code -> spec.md + plan.md (chia task không chồng file) -> worker sửa (test trước)
-> R1 Opus (sdlc:reviewer) -> sửa -> R2/R3 -> kiểm trên Pixel 8a -> commit theo giai đoạn. Base expo: `21a00b7`.
