# Báo cáo C: nâng cấp UI app Expo và header

Ngày 2026-12-12. Chỉ nghiên cứu: không sửa `src`, không commit, không cài gói hay skill.
Đầu vào: `docs/design-system.md`, `docs/design-system/DESIGN.md` và `tokens.css`, `docs/performance.md`,
`src/screens/app-header/index.tsx`, ảnh Sense trong `wattprint-fastapi/docs/references/sense/frames`.
Artifact trong [ui-research/](ui-research/):

| File | Nội dung |
| --- | --- |
| [header-options.html](ui-research/header-options.html) (ảnh: `header-options.png`) | 6 phương án header, sáng và tối, khung 412 dp, có nút hiện vùng chạm 48 dp |
| [improvements.html](ui-research/improvements.html) (ảnh: `improvements.png`) | Mẫu 3 đề xuất ưu tiên: bong bóng ở Đang dùng, trạng thái rỗng có Wappi, tile thiết bị đang bật |
| `shots/*-light.png`, `shots/sheet-light.png` | Ảnh màn thật trên Pixel 8a: Đang dùng (2 ảnh), Thống kê, Tiền, Thiết bị |
| `shots/sense-reference.png` | 5 khung Sense dùng để so sánh |

Hai mẫu HTML đọc thẳng `docs/design-system/tokens.css`, nên màu và cỡ chữ là token thật, không có giá trị tự đặt.

**Giới hạn:** ảnh màn tối không chụp được. Pixel 8a bị rút giữa chừng (chỉ kịp 5 ảnh sáng). Emulator đang có
worker khác điều khiển, nên tôi không đổi theme trong app ở đó để khỏi làm hỏng phép đo của họ. Phần đánh giá theme tối dựa
trên token, bảng tương phản trong `design-system.md` §2 và các khung tối dựng bằng token trong hai file HTML.

## 1. Skill: cái nào dùng được cho app React Native

Bối cảnh: ngày 2026-12-08 chủ project đã loại một design system mobile làm bằng `impeccable` và `design-taste-frontend`,
rồi dừng luôn Mobbin. Hướng hiện tại là hệ thống kiểu Sense của dự án (v2): tự lập luận, đổi từng thứ một. Bảng dưới đánh giá
lại các skill với ràng buộc đó.

| Skill | Làm được gì | Cần web, p5 hay canvas | Dùng được cho app RN | Chi phí, rủi ro lệch design system | Kết luận |
| --- | --- | --- | --- | --- | --- |
| `impeccable` (đã cài) | critique, audit, polish, layout, delight; có `reference/android.md`, `audit.native.md` | Script `shot`/`live` chạy trên trình duyệt; phần native chỉ là checklist | Chỉ dùng checklist Android và audit native (48 dp, cách nhau 8 dp, dark là scheme riêng, Remove animations) | Các lệnh `bolder`, `overdrive`, `colorize` sẽ đẩy UI ra khỏi Sense v2. Chủ project đã từ chối cách này | Chỉ đọc `android.md` và `audit.native.md` như checklist khi review. Không dùng để sinh thiết kế |
| `hallmark` (đã cài) | Trang web mới "trông như được thiết kế" | Web | Không. Chính skill ghi không dùng cho thiết kế đã có | Cao | Không dùng |
| `design-taste-frontend` (đã cài) | Website công ty, landing, có cổng kiểm trên trình duyệt | Web | Không | Cao, chủ project đã loại | Không dùng |
| `frontend-design` (đã cài, cùng bản với `anthropics/skills`) | Định hướng thẩm mỹ, "chấp nhận rủi ro thẩm mỹ" | Mô tả chung, ví dụ thiên về web | Một phần: đoạn "lấy chất liệu từ chủ đề" hợp với hoạ tiết năng lượng | Rủi ro lệch hệ thống cao vì skill khuyến khích phá cách | Không dùng làm quy trình. Chỉ đọc tham khảo |
| `dataviz` (đã cài) | Chọn dạng chart, công thức màu, quy tắc mark và tooltip | Không bắt buộc | Có: quy tắc dùng được cho victory-native và SVG (bong bóng, donut, bar) | Bảng màu mặc định trung tính phải thay bằng token dự án | Dùng ở bước thiết kế bong bóng và chart: chỉ phần phương pháp, màu lấy từ `--chart-*` |
| `diagram-design` (đã cài) | Sơ đồ HTML/SVG cho tài liệu | Web (tài liệu) | Không dùng trong app | Không ảnh hưởng UI | Chỉ dùng cho docs |
| `hairline-ui` (đã cài) | UI web Next/shadcn | Web | Không | Không áp dụng | Không dùng |
| `design-system` (đã cài) | Quy tắc shadcn base-nova cho `apps/dashboard` | Web | Không. Đó là hệ thống khác | Lệch hoàn toàn | Không dùng |
| `algorithmic-art` (`anthropics/skills`) | Viết tuyên ngôn thẩm mỹ, rồi sinh art p5.js có seed, xem trong HTML | p5.js và trình duyệt | Gián tiếp: xuất một hoạ tiết tĩnh (SVG hoặc PNG) cho onboarding hoặc nền trạng thái rỗng | Đầu ra là "phong trào nghệ thuật" mới, dễ lệch tông Sense. Thêm một bước chuyển p5 sang tài sản tĩnh | Có thể dùng sau, cho 1-2 hoạ tiết ngoài màn số liệu, khi chủ project duyệt hướng. Không cần ngay |
| `canvas-design` (`anthropics/skills`) | Poster, ảnh tĩnh PNG/PDF từ một triết lý thiết kế | Canvas, xuất PNG/PDF | Như trên: minh hoạ tĩnh cho onboarding, trạng thái rỗng | Cùng rủi ro. Ảnh raster phải làm 2 bản sáng và tối | Có thể dùng sau, ưu tiên thấp |
| `theme-factory` (`anthropics/skills`) | 10 bộ màu và font có sẵn cho slide và tài liệu | Không | Không. Bộ màu cố định sẽ ghi đè token emerald và Geist | Cao | Không dùng |
| `brand-guidelines` (`anthropics/skills`) | Áp nhận diện thương hiệu Anthropic | Không | Không. Đây là brand của Anthropic | Sai thương hiệu | Không dùng |
| `web-artifacts-builder` (`anthropics/skills`) | React, Tailwind 3 và shadcn đóng thành một file HTML | Web, cài npm | Không cần: mẫu tĩnh dùng HTML thường và `tokens.css` là đủ (như hai file trong `ui-research/`) | Kéo vào shadcn và Tailwind 3, lệch token | Không dùng |
| Skill trong repo: `expo-design-system`, `uniwind`, `gluestack-ui-v5`, `vercel-react-native-skills` | Token, class Uniwind (có gradient sẵn), component vendored, hiệu năng RN | Không | Có. Đây là skill đúng nền tảng | Thấp | Dùng ở bước code |

Thứ tự đề xuất:

1. **Thiết kế:** lập luận từ `DESIGN.md` và ảnh Sense, dựng mẫu HTML tĩnh bằng `tokens.css` như hai file trong
   `ui-research/`. Với bong bóng và chart, đọc thêm phương pháp của `dataviz`.
2. **Code:** dùng `uniwind`, `gluestack-ui-v5`, `vercel-react-native-skills`, theo `docs/design-system.md` và `docs/performance.md`.
3. **Review:** dùng checklist `impeccable/reference/android.md` và `audit.native.md` (chỉ đọc), rồi chụp sáng và tối trên máy.
4. **Tuỳ chọn, sau khi chủ project duyệt hướng:** `algorithmic-art` hoặc `canvas-design` sinh 1-2 hoạ tiết tĩnh cho
   onboarding hoặc trạng thái rỗng, xuất SVG, mỗi theme một bản.

Nguồn: README và `skills/<tên>/SKILL.md` trong `anthropics/skills`, đọc ngày 2026-12-12 bằng `gh api repos/anthropics/skills/contents/skills/...`.
Repo này hiện có: academy-guide, algorithmic-art, brand-guidelines, canvas-design, claude-api, discernment-nudge,
doc-coauthoring, docx, frontend-design, internal-comms, mcp-builder, pdf, pptx, skill-creator, slack-gif-creator,
theme-factory, web-artifacts-builder, webapp-testing, xlsx. Các skill đã cài đọc từ `~/.agents/skills/<tên>/SKILL.md`.

## 2. Audit UI hiện tại

Ảnh: `ui-research/shots/sheet-light.png` (Pixel 8a, sáng, khách, nhà mẫu REFIT House 2).

| Màn | Chỗ cũ, phẳng hoặc thiếu nhịp | So với design system và Sense |
| --- | --- | --- |
| Tất cả tab | Chuông và avatar là hai hình tròn 48 dp chỉ cách 4 dp, nên trông dính nhau (mục 3). Thống kê, Tiền và Thiết bị có hai tầng đầu màn: dòng tên nhà rồi tiêu đề lớn, mất khoảng 100 dp trước nội dung | Sense không có cụm này: chỉ một tiêu đề lớn, cài đặt nằm trong tab bar. Avatar 48 dp lớn hơn spec 40 dp trong DESIGN.md |
| Đang dùng | Số lớn tốt. Nhưng "Theo thiết bị" là donut 81% xám (10,8/13,3 kWh "còn lại"), nên hình chính của màn gần như một vòng xám. Banner "Kỳ này đã sang bậc 3" nền `muted` trên nền xám trông như ô bị tắt. Không có Wappi hay câu chào nào | Sense dùng bong bóng làm hình chính, có pill công suất trực tiếp. DESIGN.md cho phép một dòng chào serif của Wappi mỗi màn, nhưng màn này chưa dùng |
| Thống kê | Chart tốt (band, nét đứt). Các hàng danh sách bên dưới dùng icon nét xám đơn sắc, đều tăm tắp | Hợp hệ thống. Chỉ thiếu nhịp vì bốn hàng giống nhau |
| Tiền | Bậc giá rõ ràng. Số `446.024 ₫` màu `foreground`, còn số lớn ở Đang dùng màu `primary-strong`: hai màn dùng hai màu khác nhau cho cùng một vai trò "số chính" | DESIGN.md chưa ghi màu cho `number-xl`; nên chốt một màu |
| Thiết bị | Mọi tile cùng tint xanh dương nhạt, kể cả thiết bị đang bật. Danh sách đều và phẳng; trạng thái "đang bật" chỉ có ở dòng chữ phụ | Sense tô đặc glyph thiết bị. Theo DESIGN.md, tab đang chọn mới dùng icon tô đầy; trạng thái "đang bật" cũng nên có điểm nhấn đó |
| Theme tối (từ token, chưa chụp) | Dark dùng các bước tối của `neutral`, card sáng hơn nền một bước. Mọi cặp chữ đạt 4.5:1 theo `contrast-report.js` | Rủi ro thật chỉ ở đề xuất mới: tile tô đặc, bong bóng và dải màu (đã dựng thử bản tối trong HTML, chữ vẫn dùng cặp đã đo) |

Ngoài phạm vi UI (chuyển cho audit logic): màn Đang dùng ghi "Kỳ này đã sang bậc 3", còn màn Tiền ghi "Đang ở bậc 2"
(cùng thời điểm, cùng nhà). Viên thời tiết hiện "0°", có thể là dữ liệu thiếu được hiển thị như số thật.

## 3. Danh sách cải thiện, xếp ưu tiên

Mỗi dòng ghi chi phí hiệu năng theo `docs/performance.md`, và việc hỗ trợ dark mode, contrast, reduce motion.
Mẫu: [improvements.html](ui-research/improvements.html).

| Ưu tiên | Đề xuất | Chi phí hiệu năng | Dark, contrast, reduce motion | Hợp design system |
| --- | --- | --- | --- | --- |
| P1 | **Header phương án C** (mục 4) | Bớt một nền, không thêm view | Dùng token sẵn có. Chấm `primary` trên `background` đo được 3.28:1 sáng và 5.50:1 tối, đạt mức UI 3:1 | Có, khớp spec avatar 40 dp |
| P1 | **Tile thiết bị đang bật được tô đặc** (`bg-primary-strong`, icon FILL 1, `text-primary-foreground`) | 0 | Cặp `primary-foreground` trên `primary-strong` đo được 5.41:1 sáng, 8.80:1 tối. Chữ "đang bật" vẫn còn, nên ý nghĩa không chỉ nằm ở màu | Có. Cùng quy tắc "tô đầy = đang chọn hoặc đang chạy" |
| P1 | **Chốt màu số lớn**: mọi `number-xl` dùng `primary-strong` (hoặc mọi số dùng `foreground`), rồi ghi vào DESIGN.md | 0 | Cả hai cặp đã đo, đều đạt | Bổ sung một quy tắc còn thiếu |
| P2 | **Bong bóng thiết bị ở Đang dùng** thay donut: diện tích tỉ lệ kWh, sàn bán kính 30 dp; thiết bị lớn nhất tô đặc, còn lại tint 15%, phần chưa rõ dùng `neutral`. Thêm pill công suất trực tiếp kiểu Sense | `react-native-svg` với khoảng 8 node tĩnh, cùng thư viện với donut hiện tại, nên chi phí xấp xỉ donut. Animation vào (scale 0.9 lên 1, 300 ms) chỉ dùng transform | Chữ là `foreground` trên tint hoặc `primary-foreground` trên `primary-strong`, đều là cặp đã đo. Dùng `ReduceMotion.System`. Giữ `accessibilityLabel` tóm tắt như chart | Có. Sense-style "một hình chính", và chạm chỉ mở chi tiết, không ngụ ý điều khiển thiết bị (lý do research-a từng bỏ bong bóng) |
| P2 | **Trạng thái rỗng có Wappi** (PNG tĩnh sẵn có hoặc `WappiAvatar` đứng yên), thêm slot hình phía trên tiêu đề của `EmptyState` | Một ảnh qua `expo-image` (cache disk), dưới 50 KB. `WappiAvatar` tự dừng sau 3 s | Hình là trang trí nên `accessible={false}`. Reduce motion thì hiện mặt tĩnh (đã có) | Có. Không đặt trên màn có số liệu |
| P2 | **Một dòng chào serif của Wappi ở Đang dùng** (ví dụ "Hôm nay nhà mình nhẹ hơn mọi khi") | Font đã bundle sẵn | Màu `muted-foreground` trên `background` đo được 4.90:1 | Có. DESIGN.md cho phép đúng một dòng mỗi màn |
| P3 | **Dải màu trạng thái đầu màn Đang dùng** (`primary/10` về 0 khi dùng ít hơn thường lệ, `warning/10` khi nhiều hơn), cao 320 dp | Một View nền gradient. Uniwind hỗ trợ class gradient sẵn, không cần `expo-linear-gradient` (theo skill uniwind, **chưa thử trên máy**) | Tint 10% không chở chữ, nghĩa vẫn nằm ở chip. Gradient tĩnh, không có chuyển động | **Trái DESIGN.md** ("gradient chỉ dưới đường chart"). Cần chủ project duyệt và sửa quy tắc trước |
| P3 | **Gọn đầu màn Thống kê, Tiền, Thiết bị**: chỉ hiện dòng tên nhà khi tài khoản có từ hai nhà trở lên, hoặc đưa tiêu đề lên cùng hàng với chuông và avatar | 0 | Không đổi | Gần Sense hơn. Cần xem lại luồng đổi nhà trước khi làm |
| Không làm | Bóng hoặc elevation cho card, glass, glow, hoạ tiết trên màn số liệu, bộ màu của `theme-factory` | Bóng trên Android tốn render cho mỗi card | n/a | DESIGN.md cấm card có viền hoặc bóng; tab bar là lớp nổi duy nhất. Sense phẳng |

Thứ tự làm, mỗi lần một thay đổi như chủ project yêu cầu: header, rồi tile, màu số, trạng thái rỗng, dòng chào, bong bóng. Dải
màu và gọn đầu màn chỉ làm sau khi chủ project duyệt.

## 4. Header: phương án khuyến nghị

So sánh trực quan: [header-options.html](ui-research/header-options.html) (ảnh `ui-research/header-options.png`).

| Phương án | Hở nhìn thấy | Khoảng giữa vùng chạm | Nhận xét |
| --- | --- | --- | --- |
| 0. Hiện tại: hai hình tròn 48 dp, `gap-1` | 4 dp | 4 dp | Cùng cỡ, cùng hình, sát nhau: theo luật gần nhau và tương đồng của Gestalt, mắt đọc thành một vật hai thuỳ, nặng hơn cả tên nhà |
| A. Bỏ nền chuông | 16 dp | 4 dp | Sửa nhỏ nhất, nhưng avatar vẫn 48 dp và vùng chạm vẫn sát |
| B. Gộp một pill | 18 dp | 0 dp | Gestalt "vùng chung" hợp lý, nhưng thêm một khối trắng ở đầu màn, và hai vùng chạm liền nhau |
| **C. Chuông là icon trần, avatar 40 dp, `gap-2`** | **24 dp** | **8 dp** | **Khuyến nghị** |
| D. Hai nút tròn 40 dp, `gap-3` | 20 dp | 12 dp | Hết dính nhưng vẫn là hai khối cùng hình, góc phải vẫn nặng |
| E. Chỉ avatar, chấm thông báo trên avatar | n/a | n/a | Giống Sense, nhưng giấu kênh thông báo (thay cho email của web) sau một lần chạm thêm |

**Chọn C, vì:**

- **Đúng mẫu Material 3.** Top app bar M3 đặt các icon button chuẩn (không nền) rồi avatar ở mép phải, và cho tối đa hai
  icon cạnh avatar ([M3 app bars](https://m3.material.io/components/app-bars/guidelines)).
- **Tách vai trò bằng hình dạng.** Chuông là hành động nên vẽ bằng nét. Avatar là danh tính nên là khối màu. Khác hình
  thì mắt không gộp thành một vật nữa, và avatar thành điểm neo nhẹ ở góc.
- **Đúng spec và quy tắc chạm.** Avatar 40 dp khớp DESIGN.md ("avatar 40, vùng chạm 48"). Hai vùng chạm 48 dp cách nhau 8 dp, đúng
  hướng dẫn Material về vùng chạm ([M3 accessibility](https://m3.material.io/foundations/designing/structure),
  [M2 accessibility](https://m2.material.io/design/usability/accessibility.html)).
- **Nhẹ hơn hình chính.** Cụm bên phải nhẹ hơn tên nhà và số lớn, hợp nguyên tắc "mỗi màn một hình chính" của DESIGN.md.
- **Giữ chấm, bỏ số.** Chấm chưa đọc 8 dp (`bg-primary`) giữ nguyên. Không dùng badge có số: ít chữ hơn, và M3 cũng có
  dạng badge chấm nhỏ ([M3 badges](https://m3.material.io/components/badges/specs)).

Cách sửa nhỏ nhất (lane S, chỉ đổi style), để worker khác hoặc lượt sau làm:

1. `BellButton`: bỏ nền `bg-card` của nút chuông, giữ nền `bg-muted` khi bấm (`data-[active=true]`). Cách gọn nhất là
   thêm biến thể ghost cho `RoundIconButton` (`DetailHeader` vẫn dùng bản có nền). Cách khác là `Button variant="ghost" size="icon"`
   (48 dp, nền `bg-accent` khi bấm), nhưng phải giữ `Icon size="lg"` làm con: `ButtonIcon` ở `size="icon"` chỉ 16 dp
   (`src/skin/button.ts`). Nhãn truy cập và chấm giữ nguyên.
2. `SettingsAvatarButton`: bỏ `size="lg"`, để `Avatar` về mặc định 40 dp. Pressable bọc ngoài vẫn `min-h-12 min-w-12`.
3. Cụm phải: đổi `gap-1` thành `gap-2`.
4. Kiểm: `pnpm check`, chụp sáng và tối trên máy. Sau đó sửa dòng "Headers and tab bar" trong `docs/design-system.md` và comment
   `lg` trong `src/components/avatar.tsx` (biến thể `lg` sẽ không còn ai dùng: xoá đi).

## Chưa kiểm

- Ảnh màn tối thật (lý do ở đầu báo cáo).
- Gradient của Uniwind trên Android chưa chạy thử. Cách tính diện tích bong bóng và sàn 30 dp mới là mẫu, chưa dựng
  bằng code.
- Cỡ ảnh Wappi dưới 50 KB là mục tiêu, chưa đo.
