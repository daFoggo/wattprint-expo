# Nghiên cứu D: UI chat Wappi trên app

Ngày 2026-12-12. Phiên bản: Expo SDK 58.1, RN 0.88.2, Reanimated 4.7.1, worklets 0.13.0, FlashList 2.3.2 (`package.json`).
Chỉ nghiên cứu, không sửa `src`, không cài gói. Mẫu và ảnh trong [`chat-research/`](chat-research/). Trùng lỗi logic với
[`report-copilot.md`](report-copilot.md) thì ghi mã WAP-xx, không nhắc lại.

Kết luận ngắn: chat chậm và trông "chết" vì **cách cập nhật và cuộn**, không phải vì thiếu thư viện markdown. Web không render
markdown (bỏ dấu bằng `plainText`), nên app chỉ cần làm theo đúng cách web: ghép chữ theo đoạn, chữ mới mờ dần, chip trích dẫn,
dòng công cụ có thời gian. Thêm một thư viện: `react-native-keyboard-controller` (Expo SDK 58 khuyến nghị 1.22.7). Giữ
FlashList v2. Không dùng bộ chat dựng sẵn.

## 1. Đo trên emulator

`emulator-5554`, dev build, khách nhà mẫu REFIT House 2. `dumpsys gfxinfo com.dafoggo.wattprint.dev`, reset trước mỗi lần.

| Lần đo | Khung | Janky | p50 / p90 / p99 (ms) | Slow UI thread |
| --- | --- | --- | --- | --- |
| Wappi **đứng yên** 10 s, hội thoại có câu trả lời cuối | 138 | 96,4 % | 34 / – / – | – |
| Đang dùng đứng yên 10 s (đối chứng) | 0 | – | – | – |
| Gửi câu ở chat mới, stream đến xong (~15 s) | 979 | 20,9 % | 29 / 42 / 85 | 111 |
| Cùng lúc quay màn hình (screenrecord) | 490 | 60,6 % | 34 / 48 / 101 | 233 |
| Cuộn hội thoại 8 lần vuốt | 423 | 22,7 % | 32 / 48 / 65 | 79 |
| Cuộn tab Đang dùng 8 lần vuốt (đối chứng) | 271 | 32,1 % | 28 / 46 / 61 | – |

Lưu ý: emulator x86, bản dev (JS chưa tối ưu), số GPU của emulator vô nghĩa (p90 GPU 4950 ms). Trong lúc đo, Metro tự tải lại
nhiều lần vì worker khác sửa `src` (app nhảy về tab đầu: `shots/04-done.png`, `shots/rec-grid.png`). Chỉ so tương đối, phải đo lại
trên Pixel 8a bản release. Các con số này không cho thấy cuộn chat tệ hơn tab khác. Hai điểm rõ:

1. **Tab Wappi không bao giờ đứng yên.** Đứng yên vẫn vẽ ~14 khung/s, 96 % janky. Tab đối chứng vẽ 0. Nguồn: avatar `live`
   chạy vòng `requestAnimationFrame` gọi `setFrame` 30 lần/s trên luồng JS, mỗi lần render lại cả SVG (`src/features/copilot/components/wappi-avatar.tsx:47–80`). Câu trả lời cuối luôn `live` khi tab đang mở
   (`src/screens/wappi/workspace.tsx:247`), màn rỗng cũng vậy (`workspace.tsx:351`). Luồng JS này cũng là luồng xử lý token.
2. **Câu trả lời bị kéo ra khỏi màn khi xong.** Quay màn 10 khung/s (`shots/rec2-zoom.png`): đoạn đầu của câu trả lời hiện khoảng
   0,5 s (khung 1–5), rồi `done` thêm widget, nút, gợi ý và danh sách tự cuộn tới đáy. Người dùng thấy biểu đồ và chip, phần chữ đã
   trôi lên trên (`shots/07-after-done.png`). Nguyên nhân: `autoscrollToBottomThreshold: 0.15` (`workspace.tsx:53,364`) cộng
   `scrollToEnd` khi gửi (`workspace.tsx:125`).

Chưa chắc: chữ có thật sự đến từng token hay theo cụm. Backend phát một `token` cho mỗi delta (`wattprint-fastapi/services/copilot/copilot_service/services/chat.py:366–371`), app đọc bằng `expo/fetch` (`src/lib/http.ts:1`). Màn quay
chỉ bắt được một khung chữ dở trước khi `done`. Cần log thời điểm mỗi sự kiện trong bản dev để biết.

Tạo dữ liệu: 4 hội thoại mới trong lịch sử nhà mẫu do các câu thử. Không đổi gì khác.

## 2. So web và app từng phần

Mức: MUST = hỏng hành vi chính, SHOULD = người dùng thấy rõ kém hơn web, MINOR = nhỏ.

| Mã | Mức | Phần | Web | App | Nguyên nhân gốc |
| --- | --- | --- | --- | --- | --- |
| CHAT-01 | MUST | Cuộn khi stream/xong | `ChatScroll` theo đáy khi đang ở đáy, buông khi người dùng cuộn lên; `followKey` kéo xuống khi gửi (`packages/ui/src/components/hairline/chat-scroll.tsx:8–23`, `apps/dashboard/features/copilot/components/copilot-thread.tsx:632–639`) | Tự cuộn tới đáy khi `done`, mất phần đầu câu trả lời (đo ở mục 1) | `maintainVisibleContentPosition` ngưỡng 0,15 (`workspace.tsx:53`), `scrollToEnd` (`workspace.tsx:125`) |
| CHAT-02 | MUST | Avatar chiếm luồng JS | Avatar web dùng engine trên DOM | 30 lần `setState`/s, cả khi đứng yên (mục 1) | `wappi-avatar.tsx:57–66`, `live={focused && last}` (`workspace.tsx:247`) |
| CHAT-03 | SHOULD | Cập nhật mỗi token | Mỗi token `setThreads` (`copilot-provider.tsx:369–386`), nhưng đoạn đã xong `memo` theo chữ ký nên không render lại (`streaming-answer.tsx:119–140`) | Mỗi sự kiện: `setTurns` → `mergeMessages` duyệt lại cả mảng → `data` mới → mọi hàng đang hiện render lại | `use-chat.ts:329–330,230–255`. `AnswerCard` có `memo` nhưng nhận `retry`/`followUp` là hàm mới mỗi lần render (`workspace.tsx:250–264`), `renderItem` không ổn định (`workspace.tsx:240`) |
| CHAT-04 | SHOULD | Chữ stream | Chia đoạn theo dòng trống, chỉ từ mới mờ dần 420 ms, con trỏ nhấp nháy, `aria-busy` (`streaming-answer.tsx:75–157`) | Một `<Text>` cả chuỗi, dàn chữ lại toàn bộ mỗi token, không mờ, không con trỏ | `chat-thread.tsx:107` |
| CHAT-05 | SHOULD | Markdown, trích dẫn | Bỏ dấu markdown, `[n]` thành chip số, nguồn chỉ liệt kê cái được dẫn (`features/copilot/text.ts:4–34`) | Hiện nguyên `[1]`, `**`, `-` | Chung WAP-09. Không cần thư viện markdown |
| CHAT-06 | SHOULD | Đang nghĩ / công cụ | 3 chấm + "Wappi đang đọc dữ liệu nhà bạn" + giây chạy; vết công cụ có trạng thái từng bước, xong gộp "Đã dùng n công cụ" + thời gian (`copilot-message.tsx:184–212`) | `ActivityIndicator` + "Wappi đang trả lời…", rồi một nút ghost có spinner và nhãn bước cuối; xong chỉ "n bước" | `chat-thread.tsx:89–106`. App không lưu `startedAt`/`duration` (`src/features/copilot/stream.ts:24–49` so với `features/copilot/threads.ts:70–100`) |
| CHAT-07 | SHOULD | Bàn phím | Trình duyệt tự lo | `KeyboardAvoidingView behavior="padding"` bọc cả màn, composer đẩy theo, danh sách đổi chiều cao mỗi khung phím; không kéo-để-đóng | `workspace.tsx:280,370`. Chưa thử kỹ trên máy |
| CHAT-08 | SHOULD | Composer | Ô nhiều dòng tự giãn, Enter gửi, nút Gửi biến thành Dừng, mic nối vào nháp (`copilot-composer.tsx:77–235`) | Ô một dòng, nút Dừng là dấu ✕ (dễ hiểu nhầm là xoá), không haptic | `workspace.tsx:416–452`. `expo-haptics` chưa cài |
| CHAT-09 | SHOULD | Nút dưới câu trả lời | Icon: chép (đổi thành dấu tick), đọc to, thích/không thích có hiệu ứng (`streaming-answer.tsx:180+`) | Nút chữ "Chép câu trả lời", "Hữu ích", "Chưa hữu ích": dài, xuống dòng | `chat-thread.tsx:141–185` |
| CHAT-10 | SHOULD | Ghi chú AI | "Nội dung do AI tạo…" dưới câu trả lời xong; dòng "gửi tới OpenRouter" dưới composer (`copilot-message.tsx:312–314`, `copilot-thread.tsx:648–650`) | Không có, i18n app không có chuỗi tương ứng | Thiếu khi chép giao diện |
| CHAT-11 | SHOULD | Về tin mới nhất | Nút ↓ tròn; nở thành "● Đang viết" khi stream, "Trả lời mới" khi xong (`chat-scroll.tsx:8–23`) | Không có | – |
| CHAT-12 | MINOR | Tin mới vào | Bong bóng người dùng nền `muted` (`copilot-message.tsx:57–65`); widget, nút hiện dần | Bong bóng nền `primary-strong`, mọi thứ hiện ngay không chuyển động | `chat-thread.tsx:21–29` |
| CHAT-13 | MINOR | Bố cục câu trả lời | Không khung, chữ thẳng cột | Mỗi câu trả lời là `Card` trắng, thêm một lớp viền và padding | `chat-thread.tsx:69` |

Khớp hoặc chấp nhận được: SSE và Zod (xem report-copilot), FlashList v2 không `inverted` (đúng khuyến nghị), gợi ý hỏi tiếp chỉ ở
câu cuối (`workspace.tsx:260–264` và `copilot-message.tsx:318`), offline/lỗi/rỗng có trạng thái riêng
(`workspace.tsx:326–355`), lịch sử mở qua sheet. Các lệch logic (nháp, quyền, PII, gửi lại, xoá) nằm ở WAP-01..19.

## 3. Thư viện và mẫu cho chat AI trên RN

Chỉ ghi điều đã đọc từ trang nguồn (mục Nguồn).

| Lựa chọn | Hợp SDK 58 / New Arch | Bảo trì | Hiệu năng | Công tích hợp | Rủi ro | Quyết định |
| --- | --- | --- | --- | --- | --- | --- |
| **FlashList v2** (đã có) | Có; v2 viết cho New Arch | Shopify, docs cập nhật 2026-10 | Tái chế hàng; `maintainVisibleContentPosition` mặc định bật, `startRenderingFromBottom`, `onStartReached` | 0 | Hai issue mở về nhảy vị trí khi thêm ở đầu (#1844, #2050) | **Giữ**, đổi cấu hình cuộn |
| LegendList v3 | Trang v3 ghi "Beta" | Đang phát triển | Có `alignItemsAtEnd`, `maintainScrollAtEnd`, `anchoredEndSpace` để neo câu vừa gửi | Đổi list + test | Beta; thêm gói | Không. Chỉ xét lại nếu FlashList không neo được |
| `inverted` | – | – | Docs LegendList: gây lỗi cuộn và animation | – | Docs dự án cấm (`docs/performance.md:147`) | Không |
| **react-native-keyboard-controller** `KeyboardChatScrollView` + `KeyboardStickyView` | Expo SDK 58 khuyến nghị 1.22.7, `npx expo install`. Reanimated ≥ 4.3 không cần cờ | Tích cực | Phím và nội dung chạy trên UI thread; `blankSpace` (SharedValue) neo câu vừa gửi lên đầu; `keyboardLiftBehavior="whenAtEnd"` (kiểu ChatGPT); nhận FlashList qua `renderScrollComponent` | Vừa: `KeyboardProvider` ở root, thay `KeyboardAvoidingView` | Mô-đun native: cần build lại dev client (`pnpm android`). iOS RN ≥ 0.81 có lỗi chạm vùng `contentInset`, có prop vá | **Chọn** |
| Markdown: `react-native-enriched-markdown` + `react-native-streamdown` (Software Mansion) | Streamdown cần worklets Bundle Mode: sửa `babel.config.js`, `metro.config.js`, nên vá Metro | Mới (streamdown 32 commit) | Parse trên luồng worklet | Lớn, đụng cấu hình build | Bundle Mode mới; thừa vì web không render markdown | **Không**. Xét lại chỉ khi web chuyển sang markdown |
| Tự parse tăng dần (hàm thuần như `text.ts` web) | Thuần JS | Của mình | Chỉ đoạn cuối đổi, đoạn trước `memo` | Nhỏ, dùng lại logic web | Thấp | **Chọn** |
| Chữ mờ dần bằng Reanimated `FadeIn` | Có, `.reduceMotion()` | – | Dùng theo cụm (mỗi lần flush), không theo từng từ, để không tạo hàng trăm view | Nhỏ | `Text` lồng `Animated.Text` trong một đoạn chưa kiểm trên Android; phương án dự phòng: một `Animated.Text` cho cụm mới, đặt cạnh đoạn đã xong | **Chọn**, thử trên máy trước |
| Vercel AI SDK `useChat` + `expo/fetch` | Expo ≥ 52 | Tốt | – | Lớn: cần giao thức UI message stream, polyfill `structuredClone`, `TextDecoderStream` | Backend dùng SSE riêng (`meta/step/token/done/error`); phải viết transport | **Không**. Đã có `expo/fetch` + `readSseEvents` |
| `react-native-gifted-chat` | RN ≥ 0.70 | README: chế độ bảo trì, không thêm tính năng; tính năng mới (kể cả stream AI) sang `@kesha-antonov/react-native-chat` | FlatList | Viết lại màn | Mô hình bong bóng hai phía, không hợp câu trả lời có widget | **Không** |

Kết luận bộ chọn: FlashList v2 (giữ) + `react-native-keyboard-controller` (thêm) + hàm thuần dùng lại `plainText`/`citedSegments`
của web + Reanimated cho chuyển động + `expo-haptics` (`npx expo install`, xin duyệt khi cài). Chỉ hai gói mới, cả hai đều trong
danh sách của Expo SDK.

## 4. Thiết kế mục tiêu

Mock: [`chat-research/chat-target.html`](chat-research/chat-target.html) (mở với `#still` để chụp trạng thái cuối),
ảnh [`chat-research/chat-target.png`](chat-research/chat-target.png). 4 trạng thái × sáng/tối, khung 412 dp, màu từ `src/global.css`.

**Cấu trúc**

```text
WappiWorkspace (screens/wappi/workspace.tsx)       header 2 nút: lịch sử, mới
├─ ChatList (FlashList trong KeyboardChatScrollView)
│   ├─ UserBubble            nền muted, vào bằng FadeInDown 280 ms
│   └─ AnswerRow             không Card
│       ├─ AnswerHeader      avatar 24 + "Wappi" (+ bậc dữ liệu khi xong)
│       ├─ ToolTrace         1 dòng: spinner + nhãn thở + giây; xong: "Đã dùng n công cụ · 4,2s ›" mở sheet
│       ├─ StreamingText     đoạn memo, cụm mới mờ dần, con trỏ, chip [n]
│       ├─ Sources · Widgets · Actions (icon) · AiNote · FollowUps (stagger 60 ms)
├─ JumpToLatest              ↓ → "● Đang viết" → "Trả lời mới"
└─ Composer (KeyboardStickyView)  nhiều dòng, mic, rảnh tay, Gửi ⇄ Dừng; dòng OpenRouter ở màn rỗng
```

**Luồng dữ liệu stream**

1. `readChatEvents` như cũ. Token không `setState` ngay mà cộng vào một bộ đệm. Mỗi `requestAnimationFrame` đẩy bộ đệm vào
   state một lần (tối đa ~60 lần/s, thường ít hơn nhiều). `step`, `done`, `error` đẩy ngay.
2. Lượt đang chạy nằm ở store riêng (Zustand vanilla như web `store.ts`, hoặc `useSyncExternalStore`), khoá theo ID tin.
   `AnswerRow` của lượt đang chạy tự đăng ký theo ID; danh sách chỉ nhận mảng ID + tin đã xong, nên `data` của FlashList chỉ
   đổi khi thêm lượt, không đổi theo token.
3. `StreamingText` tách đoạn bằng hàm thuần (dời `plainText`, `citedSegments`, `toParagraphs` từ web sang
   `src/features/copilot/text.ts`, có test). Đoạn đã xong `memo` theo nội dung; chỉ đoạn cuối render lại.
4. Thêm `startedAt`/`duration` vào `applyEvent` như web để có giây chạy và "Đã dùng … · 4,2s".
5. Callback truyền xuống hàng phải ổn định (`useCallback`, hoặc hàng tự lấy hành động từ context), để `memo` có tác dụng.

**Cuộn**

- Gửi: câu hỏi neo ở đầu vùng đọc (`blankSpace` = chiều cao vùng đọc − chiều cao câu hỏi), câu trả lời mọc xuống dưới. Không tự
  cuộn theo chữ. Khi xong không nhảy. Đây là kiểu ChatGPT/Claude; trang keyboard-controller gợi ý chính `blankSpace` cho việc này.
- Người dùng đang ở đáy mà nội dung vượt màn: để FlashList giữ vị trí (`autoscrollToBottomThreshold` chỉ bật khi đang ở đáy và
  đang stream; tắt khi `done`). Cần thử trên máy, đây là chỗ rủi ro nhất.
- Mở hội thoại cũ: `startRenderingFromBottom` như hiện tại.

**Animation (Reanimated, `ReduceMotion.System` cho mọi animation)**

| Phần | Chuyển động | Thời gian |
| --- | --- | --- |
| Tin người dùng | FadeInDown 8 dp | 280 ms, ease-out |
| Đang nghĩ | 3 chấm lượn sóng; nhãn thở opacity 0,55↔1 | 1,2 s / 1,4 s lặp |
| Công cụ | spinner; khi xong spinner → dấu tick, nhãn đổi "Đã dùng…" | 200 ms |
| Chữ stream | cụm mới opacity 0→1; con trỏ nhấp nháy | 300–420 ms; 1 s |
| Widget, nút, gợi ý | FadeInUp 6 dp, lần lượt | 320–360 ms, trễ 60 ms mỗi mục |
| Gửi ⇄ Dừng | đổi icon qua scale + opacity | 200 ms |
| Về tin mới | nút ↓ nở thành nhãn | 300 ms |
| Avatar | chỉ `live` khi lượt đang chạy, rồi settle 3 s như các avatar khác; vòng vẽ giảm còn 15 khung/s hoặc chuyển sang Skia/Reanimated | – |

**Haptics** (`expo-haptics`): nhẹ khi gửi, khi bấm Dừng, khi chép; `selection` khi thích/không thích. Không rung khi `done`.

**A11y**: mỗi icon có `accessibilityLabel` (dùng chuỗi đã có: `wappi.clipboard.copy`, `wappi.feedback.good`…); vùng câu trả lời
`accessibilityLiveRegion="polite"` chỉ đọc khi `done` (đọc theo token sẽ ồn); nút Dừng có nhãn "Dừng trả lời"; vùng chạm ≥ 44 dp;
chip trích dẫn đọc "nguồn 1". Reduce motion: tắt mờ dần, con trỏ, chấm lượn sóng; avatar đứng yên (đã có).

## 5. Kế hoạch triển khai

Lane L (đổi hành vi, thêm gói native). Làm sau khi sửa WAP-01..19 hoặc gộp vào cùng đợt, vì cùng file `workspace.tsx`, `use-chat.ts`.

| # | Việc | File | Kiểm | Rủi ro |
| --- | --- | --- | --- | --- |
| 1 | Hàm thuần `plainText`, `citedSegments`, `toParagraphs` (port từ web) | `src/features/copilot/text.ts`, `text.test.ts` | Jest: ca `[3] [3] [99]`, đoạn, dấu markdown | Thấp. Gộp với WAP-09 |
| 2 | `applyEvent` thêm `startedAt`/`duration`; store lượt đang chạy + flush theo rAF | `stream.ts`, `hooks/use-chat.ts`, store mới trong feature | Jest: nhiều token trong 1 khung → 1 lần cập nhật; `done` đẩy ngay; hủy giữa chừng | Vừa: thứ tự `meta` và ID |
| 3 | `AnswerRow` không Card, callback ổn định, hàng đăng ký theo ID | `screens/wappi/chat-thread.tsx`, `workspace.tsx` | RNTL: token mới không render lại hàng cũ (đếm render bằng mock) | Vừa |
| 4 | `StreamingText` (đoạn memo, cụm mờ dần, con trỏ, chip) | `features/copilot/components/streaming-text.tsx` | RNTL + xem trên máy, bật "Remove animations" | Text lồng Animated trên Android: thử sớm |
| 5 | `ToolTrace`, `ThinkingDots`, nút icon, ghi chú AI, gợi ý stagger | `chat-thread.tsx`, i18n vi/en (`aiNote`, `notice`, `worked`) | RNTL nhãn a11y; `docs-links`/i18n test cùng khoá | Thấp |
| 6 | Cài `react-native-keyboard-controller`, `KeyboardProvider` ở root, `KeyboardChatScrollView` + `KeyboardStickyView`, bỏ `KeyboardAvoidingView` | `src/app/_layout.tsx`, `workspace.tsx` | `pnpm android`, gõ/đóng phím/kéo để đóng trên Pixel 8a | Native rebuild; tab bar nổi cần `offset` |
| 7 | Cuộn: neo câu vừa gửi (`blankSpace`), không nhảy khi xong, nút về tin mới | `workspace.tsx`, `components/jump-to-latest.tsx` | Quay màn trên máy: chữ đầu câu trả lời còn trong màn sau `done` | **Cao**: tương tác FlashList MVCP với `blankSpace` chưa có ví dụ chính thức |
| 8 | Composer nhiều dòng, Gửi ⇄ Dừng, haptics | `workspace.tsx` (hoặc `screens/wappi/composer.tsx`) | RNTL; máy thật | Thấp; cài `expo-haptics` |
| 9 | Avatar: `live` chỉ khi đang chạy; giảm tần số vẽ | `wappi-avatar.tsx`, `workspace.tsx` | gfxinfo tab Wappi đứng yên → ~0 khung | Thấp |
| 10 | Đo lại và cập nhật docs | `docs/performance.md`, `docs/design-system.md` (mục chat, motion) | gfxinfo stream/cuộn/đứng yên trên Pixel 8a bản release, ghi kèm lưu ý | – |

Thứ tự gợi ý: 9 → 1 → 2 → 3 → 4 → 5 → 8 → 6 → 7 → 10. Việc 9 nhỏ nhất mà bỏ được tải nền lớn nhất.

## Nguồn (đã mở)

- keyboard-controller, KeyboardChatScrollView: <https://kirillzyusko.github.io/react-native-keyboard-controller/docs/api/components/keyboard-chat-scroll-view>
- keyboard-controller, KeyboardStickyView: <https://kirillzyusko.github.io/react-native-keyboard-controller/docs/api/components/keyboard-sticky-view>
- Expo SDK, keyboard-controller (khuyến nghị 1.22.7): <https://docs.expo.dev/versions/latest/sdk/keyboard-controller.md>
- FlashList v2 changes: <https://shopify.github.io/flash-list/docs/v2-changes>
- Legend List v3 guides (Chat Interfaces): <https://legendapp.com/open-source/list/v3/guides/>
- react-native-enriched-markdown: <https://github.com/software-mansion-labs/react-native-enriched-markdown>
- react-native-streamdown: <https://github.com/software-mansion-labs/react-native-streamdown>
- AI SDK, Expo: <https://ai-sdk.dev/docs/getting-started/expo>
- react-native-gifted-chat: <https://github.com/FaridSafi/react-native-gifted-chat>
- Reanimated entering/exiting: <https://docs.swmansion.com/react-native-reanimated/docs/layout-animations/entering-exiting-animations/>

Chưa làm: đo trên Pixel 8a, đo bàn phím, đếm render bằng React Profiler, log thời điểm token. Ảnh đo nằm ở
[`chat-research/shots/`](chat-research/shots/).
