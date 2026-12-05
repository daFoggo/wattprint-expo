# Trạng thái (coordinator cập nhật)
1. Thiết kế 3 màn gốc: worker L (docs/mockups-mobile). Coordinator duyệt.
2. Spec + plan: worker planner.
3. Nền (component chung, nav, mock data), rồi màn theo nhóm (Codex song song, thư mục tách).
4. Soát emulator so web, sửa lặp; verify; review sdlc R1 + tối đa 2 vòng scoped.
Orca run: run_c2c31add8deb. Auth stage 1/backend: ../2026-12-05-mobile-auth-parity/review.md.

## 2026-12-05
- spec.md, plan.md xong, coordinator duyệt. Base review app mock: ef2f2bef783166f130036e0c9b440e60b6e860f7 (wattprint-expo).
- Đang chạy: task 1 (Codex). Đợt B: task 2,3; đợt C: 4-11; đợt D: 12.
- Web 500 do next dev lỗi worker; planner khởi động lại, hết.

- Đợt A xong; đợt B (task 2, 3) đang chạy. Auth trình duyệt: T1-T5 xong, đang R1.
- Ghi cho task 12: icon tab đang chọn bị nhạt (so nhãn); link "quyền riêng tư" ở sign-in mất chữ "tư".
- Đợt B xong (format xanh; docs-links xanh). Đợt C (T4-T11, 8 Codex) đang chạy; worker không dùng emulator, soát giao diện ở T12.
- Auth trình duyệt: R1 ship, 2 minor đã sửa (../2026-12-05-mobile-native-auth/review.md).
- Ghi cho task 12 (từ T9): refetch fixture có thể ghi đè thay đổi giả trong cache; xét cho mọi mutation mock (staleTime của query mock).
- Codex hết credit (reset 01:21Z 05/12). T5,6,10,11 chuyển sang Claude Sonnet; T7 đã có report đầy đủ.
- Ghi cho task 12 (từ T6): planRecordSchema thiếu trường việc/thiết bị nên bản ghi mẫu tháng 10/11 không hiện chúng.
- Ghi cho task 12 (từ T5): BarChart cột kỳ này chưa tô phần đã dùng; đếm chữ màn Hoá đơn.
- T10: khách demo (viewer) được hỏi Wappi và quản lý hội thoại của mình (07-NV-01). Kiểm ở T12: bàn phím che ô nhập, 4 nút đầu màn, sheet.
- Đợt C xong (T4-T11). T11 phát hiện: Đang dùng khi noHome không có HeaderActions nên không vào Cài đặt được, không cuộn. Bắt đầu T12.
- T12 xong: R1 + R2 (ship), full check xanh (75/679), docs, report.md, review.md. Chưa commit. Chờ user xem. Tiếp theo (khi user bảo): auth parity chặng 2, 3.
