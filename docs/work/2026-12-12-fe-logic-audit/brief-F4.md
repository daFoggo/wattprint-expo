# F4: Wappi chat (sửa logic + làm lại UI chat)

Đọc `brief-fix.md` (quy tắc chung), `report-copilot.md` (WAP-01..19), `report-chat.md` (CHAT-01..13, thiết kế §4, kế hoạch §5),
mock `chat-research/chat-target.html|png`. Phạm vi file: `src/features/copilot`, `src/screens/wappi`, `src/lib/sse*`, i18n `wappi`,
thêm `src/app/_layout.tsx` (chỉ để bọc `KeyboardProvider`), `package.json`/`pnpm-lock.yaml` qua `npx expo install` (được phép
cho 2 gói này), `docs/performance.md` và `docs/design-system.md` (mục chat, motion).

Làm theo thứ tự §5: 9 → 1 → 2 → 3 → 4 → 5 → 8 → 6 → 7 → 10, gộp từng mục WAP cùng file. Logic mới test trước (Jest/RNTL).
Gói: `npx expo install react-native-keyboard-controller expo-haptics` (đúng bản SDK 58). Sau khi cài gói native, build lại
dev cho emulator: `pnpm android` (emulator-5554; Metro 11094 có thể đang chạy, dùng lại nếu được). Tôn trọng reduce motion.
Mục 7 (neo cuộn) rủi ro cao: làm sau cùng, quay màn trên emulator chứng minh chữ đầu câu trả lời còn trong màn sau `done`,
và không nhảy khi stream. Đo gfxinfo tab Wappi đứng yên trước/sau (mục 9) và khi stream.
Giao nộp: `fix-F4.md` (bảng WAP/CHAT: đã sửa / ruling / ngoài phạm vi, số đo trước-sau) + worker_done.
