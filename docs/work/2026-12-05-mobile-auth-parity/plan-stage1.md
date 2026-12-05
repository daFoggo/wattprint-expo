# Plan đợt 1 (R1-R5)

Spec: [spec.md](spec.md). Standards: rule `auth`, `state`, `ui`. Mỗi task test đỏ trước.

| # | File | Việc | Test chứng minh |
|---|---|---|---|
| R1 | `src/lib/auth-service.ts`, `src/lib/auth-client.ts`, `src/features/auth/hooks/use-sign-in.ts` | `signIn(provider?)` -> `prompt(provider)`; chỉ Google gửi `kc_idp_hint` | auth-client, auth-mutations |
| R2 | `src/lib/auth-client.ts` | `extraParams.ui_locales = i18n.language` | auth-client |
| R3 | `src/features/auth/auth-error.ts` | 409 `code=account_deleting` -> `auth.errors.accountDeleting` | auth-error |
| R4 | `src/stores/preferences-store.ts`, `src/i18n/index.ts`, `src/components/language-switch.tsx`, sign-in, settings | lưu `language` (version 1 + migrate); i18n đọc lúc khởi động và theo store | preferences-store, i18n, sign-in, settings |
| R5 | `src/env.ts`, `src/screens/auth/sign-in.tsx` | `EXPO_PUBLIC_LANDING_URL`; link `/terms`, `/privacy` (en thêm `/en`) | env, sign-in |
| UI | sign-in, `assets/images/google.svg`, `src/components/action-icons.tsx` | nút Google (outline) rồi email, như web | sign-in; ảnh emulator |
| Docs | `README.md`, `docs/client-state.md`, `.env.example`, `wattprint-base` | cập nhật | docs-links |

Rủi ro: đổi shape store đã lưu (giữ theme qua migrate).
