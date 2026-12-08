# Nghiên cứu redesign mobile v2 (2026-12-08)

- **Đầu vào:** frame Sense (`wattprint-fastapi/docs/references/sense/frames/`), nội dung 15 màn web, Mobbin.
- **Chi tiết từng thành phần:** [research-a.md](research-a.md) (năng lượng, tiền) và [research-b.md](research-b.md) (thiết bị, Wappi, tài khoản).
- **Kiểm chứng:** 183 link Mobbin, mở cả 183. Tất cả trả 200 và đúng app, kiểm ngày 2026-12-08 qua trang `mobbin.com/explore/screens/<id>`.
- **Giới hạn:** Mobbin chỉ có iOS và web, không có Android. App năng lượng có rất ít (Octopus, Rivian, Tesla, Starlink), nên phần lớn mẫu lấy từ app sức khỏe và tài chính.

## Bản đồ màn

| Màn mobile | Vào từ | Frame Sense | Hình chính (một hình mỗi màn) | Mẫu Mobbin mạnh nhất |
|---|---|---|---|---|
| Đang dùng | tab 1 | 01-05 | câu "Hôm nay đã dùng X đ" + pill W trực tiếp + timeline | Oura Today, WHOOP My Day, Starlink power draw |
| Thống kê | tab 4 | 09-13 | chart công suất có segmented 24h/7d/30d/90d | WHOOP Trend View, Strava tuần này vs tuần trước |
| Dự báo | thẻ trong Tiền điện | 09-10 | số trung tâm "~X đ" + pill khoảng (8/10 khả năng) | Apple Weather 10 ngày, Monzo likely range |
| Tiền điện | tab 2 | 24 | 6 bậc EVN dạng thanh chia đoạn | Shell tier progress, Monzo "28 days to go" |
| Lập kế hoạch | Tiền điện → "tránh bậc N" | 09-10 (GOALS) | 3 thẻ đánh số + thanh tóm tắt dính đáy | Noom Habit Stack, Rocket Money slider |
| Kế hoạch đang chạy | Tiền điện | 06-08 | cột thực tế + đường kỳ vọng nét đứt | WHOOP Plan Overview, Cleo savings card |
| Lịch sử kế hoạch | Kế hoạch → "trước đây" | 14-15 | danh sách hàng + chip kết luận | Garmin Past Challenges, Oura pill |
| Cảnh báo | chuông | 20, 23 | danh sách theo ngày; form dạng sheet có số lớn | Coinbase, Plum alert, Crypto.com empty |
| Thiết bị | tab 5 | 14-15 | hàng phẳng: icon, tên, W, phần trăm và tiền | Google Home group label, Instagram rows |
| Chi tiết thiết bị | hàng thiết bị | 06-08, 16-20 | icon lớn + 2 thẻ số + 7 cột | Instagram daily average, Aave projection, Slack action sheet |
| Wappi | tab 3 | không có | linh vật + chip gợi ý trên ô nhập | Claude, Grok, Perplexity, OpenTable |
| Cài đặt | avatar | 21-22 | nhóm thẻ trắng, giá trị xám bên phải | Avec, Slack, Rainbow, Citi Bike |
| Tài khoản | Cài đặt | 21 | khối danh tính + vùng nguy hiểm cuối | Grok Bot account, Dott typed confirm |
| Nhà và thành viên | Cài đặt | 22-23 | sheet X/✓, mã mời lớn | Apple Maps details, Flo code, Savee roles |
| Thông báo | Cài đặt | 20, 24 | hàng switch có một dòng phụ | Wealthfront, Shopify |
| Quyền riêng tư | Cài đặt | 21 | 3 ô mức chi tiết AI + thẻ nguy hiểm | Muse data controls, Lightyear tiles |
| Đăng nhập và demo | chưa đăng nhập | không có | Google trước, rồi email; sheet chọn nhà demo | ChatGPT login, DoorDash account sheet |

## Ngữ pháp chung

1. **Một số lớn đứng đầu màn.** Dùng số tabular, đơn vị viết nhỏ, một chip so sánh ngay bên cạnh. Phần còn lại đặt sau hàng có chevron.
2. **Quy ước nét vẽ.** Nét liền là thực tế. Nét đứt là kỳ vọng, dự báo hoặc mục tiêu. Quạt nhạt là khoảng bất định. Màu xám là kỳ trước. Thống kê, Dự báo và Kế hoạch dùng chung quy ước này.
3. **Khoảng giá trị luôn hiện bằng pill.** P10-P90 và khoảng tiết kiệm đều vẽ thành một thanh pill, không bao giờ hiện hai con số đứng riêng.
4. **Chọn khoảng thời gian bằng segmented, không dùng dropdown.** Mũi tên trước/sau đặt dưới số lớn.
5. **Hàng danh sách cao 52-64.**
   - Gồm ô icon, tên, dòng phụ xám, giá trị bên phải.
   - Chỉ có chevron khi hàng mở sang màn khác.
   - Thao tác vuốt dùng cho Bỏ qua và Hủy.
6. **Mọi lựa chọn ngắn mở bằng sheet.** Sheet có tay kéo, nút X và 2-4 hàng radio. Form thì hiện con số trước, câu xem trước cập nhật trực tiếp, và một nút chính.
7. **Thao tác phá hủy dùng chữ đỏ và icon đỏ.** Luôn đặt cuối và tách riêng, kèm một dòng hệ quả màu xám. Chỉ nút xác nhận trong sheet mới tô nền đỏ. Gõ chữ để xác nhận chỉ dùng khi xóa tài khoản.
8. **Trung thực vì app chỉ đọc.**
   - Không có nút "Làm ngay" hay "Đã làm".
   - Tiến độ việc trong kế hoạch tự suy ra từ dữ liệu công tơ.
   - Giữ để xác nhận chỉ dùng khi dừng kế hoạch.
9. **Wappi.**
   - Câu người dùng là pill có tô màu. Câu trả lời là chữ trần, không có bong bóng.
   - Chip gợi ý chỉ hiện trên ô nhập trống và dưới câu trả lời cuối.
   - Hàng icon nhỏ chỉ có ở tin cuối.
   - Không có micro.
   - Sheet đồng ý chỉ hiện một lần, và dùng lại sheet đó cho bước giữ "Sửa / Gửi".

## Đề xuất chốt cho câu hỏi mở

| Câu hỏi | Đề xuất |
|---|---|
| Bậc giá: thanh chia đoạn hay danh sách dọc | Thanh 6 đoạn làm hình chính, bên dưới là danh sách dọc có giá, số kWh đã dùng và VAT |
| Dự báo: quạt hay pill | Pill làm hình chính. Quạt nhạt đặt trên đường tích lũy, kích thước nhỏ hơn |
| So sánh nhà tương tự | Dùng 3 thanh "Bạn / Trung vị / Nhóm thấp". Chỉ dùng đường phân phối khi có đủ nhà |
| Đánh dấu "ước tính" trên hàng thiết bị | Hiện chữ "~" trước số, và thanh phần trăm nét đứt như bản mock 12-05. Mobbin không có mẫu nào cho việc này |
| Lịch sử Wappi | Toàn màn hình, mở từ icon ở header, vì Wappi đã là tab giữa |
| Mã mời | Khối mã lớn có nút dán. Chưa rõ mã chỉ gồm số hay có cả chữ, cần xem API |
| Nhà demo chỉ đọc | Ẩn hẳn Sửa, Mời và Xóa. Hiện pill xám "Chỉ đọc" có icon ổ khóa |
| Thiếu mẫu Android | Lấy bố cục từ mẫu iOS. Switch, sheet và ripple theo Material 3, đúng như build Expo |
