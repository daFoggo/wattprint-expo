# Stage 3 (App) Decisions

## 1. `userReadSchema` vs `userSchema` for `PATCH /users/me` and `POST /users/me/email/confirm` (Task A1)

- **Plan text:** Task A1 noted "`userSchema` reused from `src/lib/auth-service.ts`".
- **Contract reality:** `src/lib/auth-service.ts`'s `userSchema` requires `roles: z.array(z.string())` (for `GET /users/me`), whereas the frozen API contract (`UserSchema`) and the FastAPI `UserRead` model returned by `PATCH /users/me` and `POST /users/me/email/confirm` return `{ id, email, full_name, is_active }` without `roles`.
- **Decision:** Keep `meSchema = userSchema` for `GET /users/me` and define `userReadSchema` (`{ id: z.uuid(), email: z.string(), full_name: z.string().nullable(), is_active: z.boolean() }`) in `src/features/profile/schemas.ts` for `renameMe` and `confirmEmailChange`, avoiding a `ContractError` against the real backend.
