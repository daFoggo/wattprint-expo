# Bàn giao phiên 2026-12-12 (dán nội dung dưới vào phiên mới)

```
Tiếp tục project WattPrint, app Expo (wattprint-expo), thư mục D:\Dev_Projects\project-wattprint\wattprint-expo.

Đọc trước, theo thứ tự: CLAUDE.md gốc, wattprint-expo/AGENTS.md, .claude/rules/ui.md,
docs/work/2026-12-12-fe-logic-audit/status.md, owner-feedback.md, handoff-prompt.md (file này),
plan-lawsofux-audit.md, review.md. Làm tự chủ theo CLAUDE.md gốc (sdlc + ponytail + superpowers,
commit local từng giai đoạn, KHÔNG push, không hỏi nếu không bị chặn). Trả lời tiếng Việt, ngắn.

## Việc đã xong (đều đã commit local, chưa push)
- OF-02 24 giờ riêng màn: e971382
- F4 Wappi chat (streaming, composer, history, voice) adecd3e; sửa R1 019d3b1
- OF-08 avatar Skia: b5a5cb6 (đo: chi phí nằm ở snapshot() của avatar-core, ~14-28 ms/khung trên emulator dev;
  scene.set() chỉ ~1,2 ms. Chưa đạt 60 fps trên emulator. Cần đo lại trên bản release/máy thật.)
- OF-03 "Theo thiết bị"/"Theo phòng": 5930b7b
- OF-04 màu bậc trong bảng hóa đơn: 00dda44
- OF-06 gộp thẻ "Kỳ này" + dự kiến: 7e72ad0, rồi rút gọn (1 dòng phụ, 1 dòng số liệu): b20cf3e, c1817d0
- OF-07 dự báo 7 ngày thiết bị thành cột ngày + vạch khoảng nhạt: 5d2f979, b20cf3e
- Kế hoạch audit Laws of UX: plan-lawsofux-audit.md (c1817d0)

## Việc dở
1. src/screens/wappi/workspace.tsx đang sửa dở bởi worker Orca ctx_10e71dc64b74 (scroll anchor, R1 finding 5).
   Kiểm tra `orca status`; nếu worker đã worker_done thì xem diff, bỏ console.log('F4DBG') nếu còn,
   xác minh tab Wappi mở được (từng crash ReferenceError useLayoutEffect), commit.
   R2 scoped chưa chạy: review-package.mjs <base> --since <snapshot>, ghi vào review.md.
2. B Wappi kiểu Grok: so với report-chat.md (CHAT-01..13) và chat-research/; phần lớn đã làm trong F4, kiểm trên emulator.
3. D còn lại: kiểm trên emulator thẻ Hóa đơn & VAT sau khi tierUse rút còn "61,5 kWh × 1.901 đ" (mới có test, chưa chụp).
4. E: PERF-01 baseline bản release rồi PERF-02..07 (report-perf.md); animation tab bar Android; giữ màn khi điều hướng (report-anim.md).
5. F: header phương án C, ô đặc cho thiết bị đang bật, màu số lớn, bong bóng thiết bị thay donut xám ở "Đang dùng",
   empty state có Wappi, audit cả app theo plan-lawsofux-audit.md (Money trước, rồi 3 tab chính).
   HỎI CHỦ trước: gradient đầu "Đang dùng" (mâu thuẫn DESIGN.md) và thu gọn header Thống kê/Tiền/Thiết bị.
6. G: đồ trang trí SVG (đề xuất thẩm mỹ bằng HTML mẫu từ tokens.css + ảnh chụp, chờ chủ duyệt, rồi sinh SVG sáng/tối).
7. H: `pnpm format:check && pnpm check` một lần, `npx expo-doctor`, kiểm sáng/tối trên emulator,
   cập nhật status.md và owner-feedback.md, báo cáo một dòng mỗi OF/CHAT/PERF/UI (trạng thái, commit, cách sửa).

## Yêu cầu mới của chủ (quan trọng)
- Giao diện phải GỌN: bớt dòng mô tả, hai thông số cùng ý nằm một dòng, tối đa một dòng phụ dưới số chính,
  không thẻ trong thẻ. Áp cho cả app, không chỉ Money. Audit theo https://lawsofux.com/ (dẫn link luật, không dẫn nguồn khác).
- Chủ chê biểu đồ xấu: kiểm lại mọi biểu đồ (thang bậc giá TierLadder, cột dự báo, donut) về độ gọn và dễ đọc.

## Ràng buộc
- Kiểm trên emulator-5554 (không phải điện thoại), sáng và tối, chụp trước/sau mỗi thay đổi UI.
- Metro cổng 11094. Build: `CMAKE_POLICY_VERSION_MINIMUM=3.5 npx expo run:android --device emulator-5554 --no-bundler`.
  Mở lại app: adb -s emulator-5554 shell "am start -p com.dafoggo.wattprint.dev -a android.intent.action.VIEW -d 'wattprint-dev://?__expo_url=http%3A%2F%2F10.0.2.2%3A11094&__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1'"
  Đăng nhập thử bằng "Xem thử nhà mẫu". Màn 1080x2400; tab bar y~2270 (Đang dùng x240, Thống kê 390, Wappi 540, Tiền 690, Thiết bị 840).
- Mobbin chỉ cho layout/flow; token, component, copy là của mình (Uniwind, gluestack, i18n vi/en, emerald + Geist).
  Nếu Mobbin báo cần đăng nhập/gói trả phí: dừng, báo chủ, KHÔNG thay bằng web search.
- Không `eas build`, không đụng credentials, không nâng @gluestack-ui/core@5.0.16 và utils@5.0.6,
  cài gói chỉ bằng `npx expo install`. Không bypass git hook. Header commit ≤100 ký tự, không dòng attribution.
- Python trên Windows ghi CRLF: chạy `npx prettier --write` sau khi sửa bằng script.
- Hỏi trước: push, deploy, xóa/ghi đè dữ liệu không khôi phục được, gửi nội dung ra dịch vụ ngoài.
- Không đưa .env/token/mật khẩu cho worker.

## Hai việc tồn đọng phải nhắc lại trong báo cáo cuối
- 4 cuộc hội thoại thử còn trên prod do nghiên cứu chat để lại.
- wattprint-nextjs/docs/work/2026-12-12-base-extraction/ chưa được theo dõi (không thuộc việc này).
- Mobbin MCP không dùng được trong phiên trước (báo cần gói trả phí / đăng nhập lại); ghi rõ đã dùng nguồn nào thay.

## Cây làm việc chưa commit (không phải của phiên này, đừng gộp bừa)
.impeccable/config.json, docs/work/.../plan.md (sửa), review.md (mục F4 R1, chưa commit), workspace.tsx (worker),
và các file docs/work/.../{brief-*,report-*,chat-research,ui-research,shots,fix-F4.md} chưa theo dõi.
```
