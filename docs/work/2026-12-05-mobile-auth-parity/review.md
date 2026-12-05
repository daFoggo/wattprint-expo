# Mốc review
- wattprint-expo base: 037d734e6f1e963f9b71ac41351b155fe34b4522 (snapshot, cây đang có thay đổi cũ)
- wattprint-fastapi base: 356689630db132eda5383c84e67c82e2f886bd13
- Spec được người dùng duyệt để triển khai: 2026-12-05. Review: R1 + tối đa 2 vòng scoped mỗi đợt.

## R1 đợt 1 (mobile), 2026-12-05, Opus, full

Package: base 037d734 (C:\Users\Foggo\AppData\Local\Temp\sdlc-review-037d734-31e04a2.md). Counts: must=0 should=1 minor=2.
- Should: icon mail tô đặc (`src/components/action-icons.tsx`), gây cảnh báo màu ở sign-in.
- Minor: `sign-in.tsx` expo-image dùng inline style (nên withUniwind + size-5); `openBrowserAsync` nuốt lỗi.
Đang sửa; R2 scoped sau đó.

## R1 backend khách demo, 2026-12-05, Opus, full: ship
Base 3566896 (package sdlc-review-3566896-e0c7dc1.md). must=0 should=0 minor=1.
- Minor (đã sửa): docs/system/auth/keycloak.md thiếu 503 `demo_unavailable` ở refresh và logout khách.
- Reviewer không phán: đăng xuất không trả suất (giữ 24h, trần 100); đường mobile dùng chung hạn 20/phút với web.
- Chưa kiểm: `XFF_TRUSTED_HOPS=1` trên prod, full test suite. Rounds: 1/3.

## R2 đợt 1, scoped: ship
Package sdlc-review-262f27a-6faeebf (since 262f27a). Cả 3 finding ADDRESSED; must=0 should=0 minor=0. Rounds: 2/3.
Xong đợt 1: pnpm check 540/540 (worker J), format:check chạy lại đạt. Chưa kiểm: R3 trên máy, Google local (redirect_uri_mismatch), theme sáng, điện thoại thật.
Còn đợt 2 (R6-R10) và đợt 3 (R11-R14): hoãn tới sau app mock (UI đợt đó dựng trong mock trước).
