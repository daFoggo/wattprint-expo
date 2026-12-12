# Kế hoạch audit giao diện theo Laws of UX

Yêu cầu của chủ project (2026-12-12): giao diện gọn hơn, bớt dòng mô tả, không tách hai thông số ra hai dòng. Audit cả app theo https://lawsofux.com/.

Nguồn: danh sách 30 luật đọc từ https://lawsofux.com/ ngày 2026-12-12. Mỗi phát hiện dẫn link luật tương ứng, không dẫn nguồn khác.

## Điểm khởi đầu: thẻ "Kỳ này" (đã sửa, `b20cf3e`)

| Trước | Sau | Luật |
| --- | --- | --- |
| 2 dòng chữ xám cho ngày và kỳ, 2 dòng cho kWh và hôm nay, thêm dòng khoảng giá | 1 dòng tiêu đề phụ, 1 dòng số liệu, bỏ dòng khoảng giá (đã có ở màn dự báo) | [Cognitive Load](https://lawsofux.com/cognitive-load/), [Law of Proximity](https://lawsofux.com/law-of-proximity/), [Occam's Razor](https://lawsofux.com/occams-razor/) |

## Luật dùng để chấm (chọn theo việc app làm, bỏ phần còn lại)

| Nhóm | Luật | Câu hỏi khi chấm một màn |
| --- | --- | --- |
| Tải nhận thức | Cognitive Load, Occam's Razor, Miller's Law, Chunking, Choice Overload, Hick's Law | Có dòng, số, nút nào bỏ đi mà màn vẫn đủ nghĩa? Một khối có quá 5 đến 7 mục không? |
| Nhóm thị giác | Law of Proximity, Common Region, Similarity, Uniform Connectedness, Prägnanz | Hai số cùng một ý có nằm trên một dòng không? Thẻ có lồng thẻ không? |
| Nhấn mạnh | Von Restorff, Selective Attention, Serial Position | Mỗi màn có đúng một thứ nổi nhất không? Việc chính nằm đầu hoặc cuối? |
| Thao tác | Fitts's Law, Jakob's Law, Doherty Threshold | Nút chính có to và gần ngón cái không? Có hành vi lạ so với app khác? Phản hồi dưới 400 ms? |
| Động lực | Goal-Gradient, Zeigarnik, Peak-End | Tiến độ (kỳ hóa đơn, kế hoạch tiết kiệm) có thấy được không? Cuối luồng có kết thúc rõ không? |
| Nhận thức | Mental Model, Aesthetic-Usability | Tên và hình có khớp cách người dùng nghĩ về tiền điện không? |

Không dùng: Cognitive Bias, Parkinson, Pareto, Postel, Tesler, Paradox of the Active User, Flow, Working Memory (gộp vào Cognitive Load). Lý do: không đo được trên màn tĩnh hoặc không áp cho app này.

## Phạm vi (13 nhóm màn, mỗi nhóm sáng và tối)

Tab: Đang dùng (`now`), Thống kê (`stats`), Wappi (`wappi`), Tiền (`money`), Thiết bị (`devices`).
Phụ: `activity`, `alerts`, `notifications`, `plan`, `settings`, `auth`, `no-home`, trạng thái rỗng, lỗi, offline.

## Cách làm (từng nhóm, một việc một lần)

1. Chụp màn trên `emulator-5554`, sáng và tối, dữ liệu nhà mẫu.
2. Chấm bằng bảng trên. Mỗi phát hiện ghi: màn, luật (link), thứ cần bỏ hoặc gộp, ước lượng số dòng bỏ được.
3. Ưu tiên theo mức độ: số dòng bỏ được nhân với tần suất mở màn (tab chính trước).
4. Sửa một nhóm, chụp trước và sau, chạy test của màn đó, commit riêng.
5. Chỉ bỏ chữ, không bỏ chức năng. Nội dung cắt khỏi màn chính thì chuyển sang màn chi tiết đã có.

## Quy tắc gọn (rút ra từ thẻ "Kỳ này")

- Hai thông số cùng một ý: một dòng, ngăn bằng dấu chấm giữa.
- Tối đa một dòng phụ dưới số chính.
- Chi tiết thứ hai (khoảng giá, trung bình ngày) nằm ở màn chi tiết, không ở thẻ tổng quan.
- Một thẻ một tiêu đề. Không đặt thẻ trong thẻ.
- Ngày và tiến độ không viết dạng `12/31` khi dễ nhầm với ngày tháng.

## Thứ tự

1. Money (đã làm thẻ đầu; còn thẻ Bậc giá, Hóa đơn và VAT, các thẻ dưới).
2. Đang dùng, Thống kê, Thiết bị (tab chính).
3. Wappi, Alerts, Notifications, Plan.
4. Settings, Auth, trạng thái rỗng, lỗi.

## Cần hỏi chủ project trước khi làm

- Gradient đầu màn Đang dùng (mâu thuẫn DESIGN.md).
- Thu gọn header trên Thống kê, Tiền, Thiết bị.
- Cắt mô tả có cần giữ bản đầy đủ ở đâu đó (ví dụ nút "Giải thích") hay bỏ hẳn.

## Kiểm chứng

Chụp trước và sau cho mỗi nhóm, test màn đó xanh, `pnpm format:check && pnpm check` một lần ở cuối. Báo cáo cuối: một dòng mỗi phát hiện (màn, luật, đã bỏ gì, commit).

## Kết quả (2026-12-12)

| Màn | Đã làm | Luật | Commit |
| --- | --- | --- | --- |
| Tiền | Gộp thẻ kỳ này và dự kiến, bỏ dòng lặp, bảng bậc một dòng | [Cognitive Load](https://lawsofux.com/cognitive-load/), [Law of Proximity](https://lawsofux.com/law-of-proximity/) | `7e72ad0`, `b20cf3e`, `c1817d0` |
| Đang dùng | Một màu số chính, ô đặc cho thiết bị đang chạy, gộp cảnh báo vào danh sách, bớt mô tả | [Von Restorff](https://lawsofux.com/von-restorff-effect/), [Occam's Razor](https://lawsofux.com/occams-razor/) | `5554bfa`, `283df62`, `a4467cf`, `0a04a37` |
| Thống kê | Bỏ chú thích khoảng đo dang dở (đã có nét đứt), sắp lại liên kết | [Occam's Razor](https://lawsofux.com/occams-razor/), [Serial Position](https://lawsofux.com/serial-position-effect/) | `758762b`, `7579e49` |
| Thiết bị | Sắp theo việc người dùng làm được, chú thích biểu đồ còn một cụm | [Serial Position](https://lawsofux.com/serial-position-effect/), [Cognitive Load](https://lawsofux.com/cognitive-load/) | `758762b`, `7579e49` |
| Lập kế hoạch | Ẩn dòng tổng "0 kWh" khi chưa chọn gì | [Cognitive Load](https://lawsofux.com/cognitive-load/) | `7579e49` |
| Trạng thái rỗng | Một hình, một câu | [Occam's Razor](https://lawsofux.com/occams-razor/) | `2af5364`, `178ffb2` |

Giữ nguyên: gradient đầu màn Đang dùng và header ba tab (chờ chủ project quyết).
