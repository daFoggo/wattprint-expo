# F5. Nền tảng: tài khoản, quyền riêng tư, thông báo

Mã tham chiếu web đối chiếu theo [report-platform.md](report-platform.md). Lane L, mã nằm trong worktree chung, chưa
commit. Worker trước (codex, antigravity) làm phần lớn code và test; worker này rà lại từng mục, sửa test sai vị trí, làm
PLT-15 và chạy kiểm tra. Điều phối viên review độc lập và kiểm giao diện trên thiết bị.

| Mã | Trạng thái | Thay đổi và kiểm tra |
| --- | --- | --- |
| PLT-01 | Đã sửa | `src/screens/settings/privacy.tsx` tách quyền Wappi khỏi mức chi tiết: công tắc quyền ghi consent, mức ngày/giờ ghi riêng, bật lần đầu mở `ConsentSheet` dùng chung với chat Wappi và chỉ ghi sau khi đồng ý. Không còn ghi `granted: true` trước khi PATCH mức. Nhãn VI/EN trong `privacy.vi.json`, `privacy.en.json`. `privacy.test.tsx` kiểm payload bật lần đầu và lưu mức ngày thất bại. |
| PLT-02 | Đã sửa | `use-privacy-actions.ts` sau DELETE thành công reset cache energy của nhà, billing, devices và stats phụ thuộc nhà rồi invalidate `kept`. Test xóa rồi quay về màn đã có cache. |
| PLT-03 | Đã sửa | `http.ts` truyền token bị từ chối vào `onSessionExpired`; `session.ts` kết thúc phiên khi FastAPI từ chối token mới, bỏ qua nếu token đó không còn là token hiện hành, giữ hành vi offline khi chưa lấy được token. `auth-token.ts` thêm `isCurrent`. `session.test.ts` kiểm nhánh từ chối và nhánh mạng lỗi. |
| PLT-04 | Đã sửa | `privacy-data.tsx` dịch bên nhận và loại dữ liệu bằng nhãn `wappi.sent.*`, hiện mức ngày/giờ khi có `detail`, bên nhận cũ rơi về nhãn `former`. Giữ cảnh báo nhật ký thiếu dịch vụ. `privacy-data.test.tsx`. |
| PLT-05 | Đã sửa | `privacy.tsx` hiện trạng thái loading/lỗi/offline riêng cho từng query qua `settings-query-state.tsx`; mở xóa lịch sử chỉ khi `can_erase === true`; có giải thích khi `can_erase === false`; không suy ra mức Wappi là ngày khi không có nhà. `privacy.test.tsx`. |
| PLT-06 | Đã sửa | Privacy có hàng xóa toàn bộ hội thoại Wappi, dùng lại hook `useConversationActions` và hộp xác nhận hiện có, kèm giải thích bản sao đã gửi ra ngoài không thu hồi được. Chuỗi trong `privacy.*.json` (`deleteChats`). Test trong `privacy.test.tsx`. |
| PLT-07 | Đã sửa | `notifications.tsx` giữ loading/lỗi/offline riêng cho consent email, khóa công tắc đến khi biết giá trị, thêm dòng giải thích email là kênh riêng khi email tắt (`offHint`). `notifications.test.tsx`. |
| PLT-08 | Đã sửa | `use-update-notification-preference.ts` đặt `mutationKey`; `notifications.tsx` khóa các công tắc cùng cache khi một PATCH đang chờ (`useIsMutating`). `notifications.test.tsx` kiểm không gửi hai PATCH chồng nhau. |
| PLT-09 | Đã sửa | `email-sheet.tsx` ở bước nhập mã có nút gửi lại, gọi lại `sendCodeWithToken` với email đang chờ và giữ xử lý step-up. `email-sheet.test.tsx`. |
| PLT-10 | Đã sửa | Email và mật khẩu báo `sessions_revoked` qua `onSaved`; `account.tsx` giữ banner cảnh báo cùng nút dẫn đến Sessions. `account.test.tsx` kiểm với đổi mật khẩu (test này worker trước đặt ngoài `describe`, đã chuyển vào trong để dùng chung setup). |
| PLT-11 | Đã sửa | `account.tsx` giữ lỗi `home_has_members` thành banner cạnh thao tác xóa kèm nút mở cài đặt Nhà. `account.test.tsx`. |
| PLT-12 | Đã sửa | `src/features/privacy/api.ts` bỏ fallback `home_not_found` ở `fetchHomePrivacy`; fallback chuyển vào `keptQuery`, nên màn Privacy giữ hành vi cũ còn xuất dữ liệu báo lỗi khi lượt đọc thứ hai mất nhà. `export.test.ts`. |
| PLT-13 | Đã sửa | `step-up-error.ts` tách `attempts_left` dương, bằng 0 và thiếu trường; thêm `codeLocked` VI/EN. `step-up-error.test.ts`. |
| PLT-14 | Đã sửa | `privacy-data.tsx` định dạng ngày outbound, dữ liệu cũ nhất, mốc đã xóa bằng `formatVnDayLabel(..., { dateStyle: 'medium' })`, ISO giữ nguyên khi gọi API. `privacy-data.test.tsx`. |
| PLT-15 | Đã sửa, ruling một phần | `src/i18n/index.ts`: khi chưa có lựa chọn đã lưu và ngôn ngữ thiết bị không thuộc VI/EN thì rơi về VI như web (trước là EN), `ui_locales` gửi Keycloak đi theo. Ruling: giữ việc ưu tiên ngôn ngữ thiết bị khi là VI hoặc EN, vì là quy ước hệ điều hành trên mobile và web không có thiết bị để đoán; chi phí nếu sai là máy tiếng Anh lần đầu mở app thấy EN thay vì VI. `index.test.ts`. |
| PLT-16 | Đã sửa | `password-sheet.tsx` nhập một lần như web, kiểm 1..256; sai độ dài dùng khóa `tooLong` riêng, bỏ trống dùng `required`; bỏ chuỗi xác nhận và `mismatch`. `password-sheet.test.tsx`. |
| PLT-17 | Đã sửa | `sessions.tsx` chuyển phiên từ 7 ngày trở lên sang ngày lịch theo giờ Việt Nam (bỏ năm khi cùng năm), dưới 7 ngày giữ mốc tương đối. `sessions.test.tsx`. |

## Kiểm tra

- Jest phạm vi `src/screens/settings`, `src/features/{privacy,profile,notifications}`, `src/lib`, `src/i18n`, `scripts`:
  753 đạt, 9 lỗi. Cả 9 lỗi nằm ở `scripts/docs-links.test.ts` do các file báo cáo audit (brief-chat, brief-F4,
  report-chat, report-copilot, report-energy, report-insight, report-money, report-platform, report-ui) chứa đường dẫn
  viết tắt `W/`, `A/`, `S/` hoặc `B/` trong dấu backtick; không phải file F5 và nằm ngoài phạm vi. Cần coordinator xử lý khi
  chốt tài liệu audit.
- ESLint không cảnh báo trên các file TypeScript đã đổi trong phạm vi F5. Prettier đã chạy `--write` trên các file đó.
- `tsc --noEmit`: ba lỗi, đều ở file task F4 đang sửa (`widget-view.test.tsx`, `chat-thread.tsx`, `workspace.tsx`), không
  thuộc F5.
- Prettier `--check` còn báo bảy file trong `src/features/copilot` (F4).
- Chưa chạy trên emulator.

## Ngoài phạm vi

- Lỗi tsc và prettier ở `src/features/copilot`, `src/screens/wappi` (F4).
- `scripts/docs-links.test.ts` với đường dẫn viết tắt trong các báo cáo audit (coordinator).
- `settings/home*` (F2) có thay đổi chung worktree nhưng không đụng tới.
