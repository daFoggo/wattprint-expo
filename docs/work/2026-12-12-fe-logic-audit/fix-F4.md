# F4 · Wappi chat và copilot

Sửa logic Wappi theo `report-copilot.md` (WAP-01..19) và làm lại UI chat theo `report-chat.md` (CHAT-01..13).
Commit `adecd3e` (bản dựng lại), `019d3b1` (sửa theo R1). Phần neo cuộn ở `workspace.tsx` và câu thông báo OpenRouter
chưa commit, điều phối viên commit.

## Bảng việc

| Mã | Trạng thái | Thay đổi và kiểm chứng |
| --- | --- | --- |
| WAP-01 | Đã sửa | Nháp lưu theo từng hội thoại (`active-thread.ts`), chuyển sang ID thật khi có `meta`. Test nháp theo hội thoại trong `wappi.test.tsx`; bấm gợi ý không xoá nháp đang gõ. |
| WAP-02 | Đã sửa | Ngày hết hạn lấy `ends_at - 1 ms` theo giờ Việt Nam (`widget-view.tsx`). Test `widget-view.test.tsx`. |
| WAP-03 | Đã sửa | Lời mời đồng ý hiện trước mic và trước lần gửi đầu, ghi rõ OpenRouter và mô hình giọng nói. Test consent trong `wappi.test.tsx`. |
| WAP-04 | Đã sửa | `consent_required` hoặc quyền đã rút: ẩn chat, chỉ hiện lời mời. Test trong `wappi.test.tsx`. |
| WAP-05 | Ruling | Câu gõ có email/số điện thoại: cho sửa hoặc “Gửi bản đã che” (`[email]`), như web; tắt khi bản che dài quá 2000 ký tự. Chế độ rảnh tay che rồi gửi luôn vì không có màn sửa. Test trong `wappi.test.tsx`, `voice.test.tsx`, `privacy.test.ts`. |
| WAP-06 | Đã sửa | Chat mới bằng giọng nói dùng chung `send`, giữ ID mới khi quay về. |
| WAP-07 | Đã sửa | Rảnh tay có gửi/ngắt từng lượt và trần thời lượng (`voice.tsx`). Một phần TTS lỗi vẫn đọc cả câu (R1 #1). Test `voice.test.tsx`. |
| WAP-08 | Ruling | Đọc to theo từng câu qua `speakPart`, lỗi thì đọc cả file. Phát luồng có xác thực cần token/phiên, thuộc F5. |
| WAP-09 | Đã sửa | Bỏ dấu Markdown, đánh số trích dẫn theo lần xuất hiện, nguồn chỉ liệt kê cái được dẫn (`text.ts`). Test `text.test.ts`. |
| WAP-10, WAP-11 | Đã sửa | Biểu đồ vẽ từng thiết bị, KPI lấy điểm cuối, nhãn giờ/ngày theo giờ Việt Nam, kể cả nhãn có múi giờ (`chart.ts`). Test `chart.test.ts`. |
| WAP-12 | Đã sửa | Xoá chờ hết cửa sổ Hoàn tác rồi mới gửi DELETE; hai lần xoá chồng nhau dùng `mutateAsync(...).finally(forget)`. Test `wappi.test.tsx`, `use-conversation-actions.test.tsx`. |
| WAP-13 | Đã sửa | Thẻ kế hoạch đọc `tip.<key>` kèm `params` (`widget-view.tsx`). Test `widget-view.test.tsx`. |
| WAP-14 | Đã sửa | Thử lại thay câu hỏi của lượt cuối, không thêm câu trùng; câu hỏi chỉ hiện một lần khi đang trả lời (OF-01). Test `use-chat.test.tsx`. |
| WAP-15 | Đã sửa | Mic nối transcript vào nháp đang có. |
| WAP-16 | Đã sửa | Thẻ cảnh báo mở đúng cảnh báo theo ID, tiền định dạng theo locale; `?watch=` mở tab Theo dõi. Test `alerts.test.tsx`. |
| WAP-17 | Đã sửa | Wappi rảnh tay đổi mood theo lượt chat, có `happy` sau `done`. |
| WAP-18 | Ruling | Giữ tìm không dấu (gõ không dấu vẫn ra kết quả), thêm nhóm theo ngày như web (`history.ts`). Test `history.test.ts`. |
| WAP-19 | Đã sửa | Bốn câu mở đầu như web. |
| ALT-09 | Đã sửa | Wappi tạo/huỷ watch xong thì làm mới `alertsKeys.watches(homeId)`. Test trong `wappi.test.tsx`. |
| CHAT-01 | Đã sửa | Neo cuộn: câu vừa gửi lên đầu màn, câu trả lời mọc bên dưới, khoảng trống đệm giữ chỗ. Xem mục Neo cuộn. |
| CHAT-02 | Đã sửa | Avatar chỉ chạy khi màn đang mở và ở lượt cuối. Wappi đứng yên 10 giây: 3 khung (trước: 138 khung, 96,4% giật). |
| CHAT-03, CHAT-04 | Đã sửa | Chữ stream chia đoạn, đoạn xong không render lại (`streaming-text.tsx`, `live-answer.ts`). Test `live-answer.test.ts`. |
| CHAT-05 | Đã sửa | Xem WAP-09; chip trích dẫn không còn là nút, nút Nguồn mở sheet (R1 #2). |
| CHAT-06 | Đã sửa | Ba chấm, “Wappi đang đọc dữ liệu nhà bạn” kèm giây chạy, xong gộp “Đã dùng n công cụ”. |
| CHAT-07 | Đã sửa | `react-native-keyboard-controller`: `KeyboardProvider` ở root, list `KeyboardChatScrollView`, composer `KeyboardStickyView`. Màn chưa có tin co lên trên composer nên chữ chào không bị bàn phím đè. |
| CHAT-08 | Đã sửa | Ô nhiều dòng tự giãn tới `max-h-32`, hiện đủ dòng đầu; Gửi thành Dừng; nền composer `bg-background`. |
| CHAT-09 | Đã sửa | Nút icon: chép (tick, tự về sau 2 giây), đọc to, thích/không thích, chia sẻ. |
| CHAT-10 | Đã sửa | Ghi chú AI dưới câu trả lời xong; dòng OpenRouter dưới composer, rút gọn còn một dòng (“Câu hỏi và số liệu gửi tới OpenRouter (ngoài Việt Nam).”). |
| CHAT-11 | Đã sửa | Nút về tin mới nhất (`jump-to-latest.tsx`). |
| CHAT-12, CHAT-13 | Đã sửa | Bong bóng người dùng nền `muted`, chỉ FadeIn; câu trả lời không còn khung `Card`. |

Mục 9 trong R1 (comment lạc ở `workspace.tsx`) đã xoá.

## Neo cuộn và R1 #5

Neo theo chỉ số hàng: `send` ghi chỉ số hàng của câu hỏi (thử lại thì là hàng câu hỏi cũ). Mỗi lần nội dung hoặc khung list
đổi cỡ, `fillBelow` đọc `getLayout(index).y` của hàng đó, đặt khoảng đệm đáy bằng phần màn còn trống, và cuộn tới hàng một
lần. Cách này đúng cả khi chip gợi ý của câu trả lời trước biến mất lúc gửi. Key theo vị trí, nên câu hỏi đổi sang ID server
cũng không mất neo. Bỏ `startRenderingFromBottom`, vì nó đệm nội dung ngắn bằng chiều cao màn và che chiều cao thật của lượt.

R1 #5 (câu đầu trong chat mới bị nhảy): `initialScrollIndex` cuộn list vừa mount, đè lên neo. Giờ list mount bởi câu hỏi đầu
(`chat.isReplying`) không dùng `initialScrollIndex`; chat mở từ lịch sử vẫn mở ở hàng cuối.

Quay màn trên emulator (`emulator-5554`, bản dev, nhà mẫu):

- Trước (HEAD `019d3b1`): khung 6–8 nhảy rồi mới về chỗ.
- Sau: câu hỏi ở đầu màn từ lúc đang nghĩ, qua lúc stream, tới sau `done`, không nhảy.
- Câu thứ hai trong cùng hội thoại: câu hỏi lên đầu màn, câu trả lời trước cuộn khuất phía trên.

gfxinfo 30 giây từ lúc gửi câu đầu trong chat mới:

| Bản | Khung | Giật | p50 / p90 / p99 (ms) |
| --- | --- | --- | --- |
| Trước, lần 1 | 180 | 90,00% | 65 / 133 / 400 |
| Trước, lần 2 | 196 | 90,31% | 61 / 101 / 550 |
| Sau, lần 1 | 178 | 92,70% | 69 / 150 / 250 |
| Sau, lần 2 | 166 | 92,77% | 69 / 150 / 950 |

Caveat: lúc đo, các worker khác đang chạy jest và tsc trên cùng máy, nên emulator bị tải nặng. Hai bản trước và sau
ngang nhau trong mức nhiễu. Số này không so được với mốc trong `report-chat.md` (979 khung, 20,9% giật, p50/p90/p99
29/42/85), vì mốc đó đo lúc máy rảnh. Bản sửa chỉ bớt một lần cuộn, không thêm việc mỗi khung.

## Kiểm tra

- `prettier --check`, `eslint --max-warnings 0` cho `workspace.tsx` và i18n `wappi`: sạch.
- `tsc --noEmit`: không lỗi.
- `jest src/screens/wappi src/features/copilot`: 18 suite, 89/89 pass.
- logcat `ReactNativeJS` sau các lần quay: không có dòng E/W.

## Chưa kiểm

- `KeyboardProvider` ở root trên các màn có ô nhập khác (đăng nhập, đổi mật khẩu, đổi email, đặt tên nhà, thêm watch).
- Dòng OpenRouter một dòng chưa chụp trên máy. Sau lần nạp lại cuối, app emulator về màn đăng nhập, và worker không tự đăng
  nhập lại. Câu mới có 55 ký tự, câu cũ là 69 ký tự và vẫn tràn sang dòng hai.
- gfx khi stream lúc máy rảnh, để so với mốc.

## File ngoài phạm vi đã sửa

`src/screens/alerts/index.tsx`, `src/screens/alerts/alerts.test.tsx` (`?watch=`), `jest.setup.ts` (mock
keyboard-controller), `src/app/_layout.tsx` (`KeyboardProvider`).

## Đang chờ

Đối chiếu UI chat với Grok trên Mobbin: Mobbin MCP chưa kết nối trong phiên. Phần này chờ chủ project kết nối MCP
(`/mcp`) hoặc mở mobbin.com trên Chrome. Không dùng web search thay.
