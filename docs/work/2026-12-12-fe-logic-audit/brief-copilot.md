# Vùng: Wappi (chữ + giọng)

Đọc trước: brief-common.md cùng thư mục.

Báo cáo ghi vào: report-copilot.md

Phạm vi:
- Web: features/copilot (stream.ts, store.ts, threads.ts, sent.ts, text.ts, moods.ts, chart.ts, voice.ts, live-speech.ts, privacy.ts, schemas.ts, actions.ts, components), packages/ui-patterns/src/wappi.tsx.
- App: src/features/copilot, src/lib/sse.ts, phần giọng (ghi âm, đọc câu trả lời, rảnh tay).
- Chú ý: phân tích SSE/sự kiện stream, đồng ý riêng tư/consent, chặn số điện thoại/PII, luồng hội thoại và lịch sử, nguồn trích dẫn, biểu đồ trong câu trả lời, mood, giới hạn độ dài, retry/hủy, hết giờ rảnh tay.
