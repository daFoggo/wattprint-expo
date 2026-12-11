# Account and settings inside the app and the web, not on Keycloak pages

Research only, 2026-12-11. Spans the expo app, the web dashboard and the FastAPI account service. Written against
Keycloak image `quay.io/keycloak/keycloak:26.2` (wattprint-fastapi docker-compose.yml, a floating tag; last measured
26.2.5). Nothing here is built yet; it needs the owner's go-ahead because it is a lane L change in three repos.

## Today

Only account deletion runs in the app and the web. Every other account feature leaves for Keycloak: the expo app
through `kc_action` (`src/lib/auth-client.ts`, `src/lib/auth-service.ts`) or the account console
(`src/screens/settings/account.tsx`), the web through the same `kc_action` and console links.

## Per feature

"Admin API" means the Keycloak Admin REST API, called by the account service with its own service account.
"Step-up" means re-authentication before a sensitive change (see Design).

| Feature | Native plan | Backend | Security notes |
| --- | --- | --- | --- |
| Sign-in | Stays in the system browser | None | RFC 9700 §2.4: no password grant (ROPC). RFC 8252: native apps use the external browser. Native Google needs the JWT authorization grant (Keycloak 26.6+, no refresh token) |
| Edit name | Native form, `PATCH /users/me {full_name}` | Read the user, set `firstName`/`lastName`, `PUT /admin/realms/{realm}/users/{id}`; update `tb_users.full_name` | Only the name fields pass; audit |
| Change email | New email, OTP sent to it, confirm | `POST /users/me/email`, `POST .../confirm` sets `email` and `emailVerified=true`, same moment as `tb_users.email` | Step-up; notify the old address; revoke other sessions; duplicate email gives 409 |
| Change or set password | Native form plus step-up; Google-only users can set one | `POST /users/me/password` → `PUT users/{id}/reset-password` (`temporary=false`), revoke other sessions | Never check the old password with the password grant. Unverified: whether admin reset applies the realm password policy |
| 2FA (TOTP) | Turn on: stays in the browser (Keycloak required action). Turn off: native | `DELETE users/{id}/credentials/{credentialId}` | No Admin API to enrol TOTP; native enrolment would need a Java SPI, not recommended |
| Sessions and devices | Native list, sign out one session, sign out everywhere else | `GET users/{id}/sessions`, `DELETE /admin/realms/{realm}/sessions/{id}`, `POST users/{id}/logout` | Check the session belongs to the caller (IDOR). Sessions carry IP, start, last access and clients, not a device name |
| Link or unlink Google | Unlink: native. Link: browser (Google consent), `kc_action=idp_link:google` (Keycloak 26.3+) | `DELETE users/{id}/federated-identity/{provider}` | Refuse unlink when the user has no password, or they lock themselves out; step-up |
| Email verification | Unchanged at sign-up; OTP when the email changes | Optional resend: `PUT users/{id}/send-verify-email` | Rate limit |
| Forgot password | Native screen asks for the email; the link in the mail still opens Keycloak | Anonymous `POST /auth/forgot-password` → `PUT users/{id}/execute-actions-email ["UPDATE_PASSWORD"]` | Always 202 (no account probing); rate limit per IP and email at Envoy |
| Delete account | Already native; add step-up | `DELETE /users/me` requires a step-up token | Today there is no re-authentication: the gap to close first |
| Web sign-out | Server-side logout with the refresh token, as the app does | None | Low priority, avoids a page flash |

## Design

- A new confidential client `wattprint-account-admin` with only a service account holding `manage-users` and
  `view-users`, its secret held by the account service only. `manage-users` covers every user of the realm, so a
  leak of that service is a leak of every account: separate secret, no sharing with the demo admin client.
- Step-up: a 6-digit code to the verified email, 10 minutes, 5 tries, bound to user and purpose, exchanged for a
  short step-up token used by email, password, unlink, 2FA off and delete. Works for Google-only users, no ROPC.
  A user with TOTP on does step-up in the browser (`prompt=login&max_age=0`) so 2FA is not bypassed.
- After a password or email change: revoke every session but the current one, mail the old address, write an
  audit row (new table, new migration).

## Order

1. Backend base: admin client (created on the running realm with `kcadm`, also written to the realm JSON), Admin
   API module, audit table, step-up OTP.
2. Sessions: list, revoke, sign out elsewhere.
3. Edit name.
4. Step-up on delete account.
5. Change or set password.
6. Change email.
7. Native forgot password.
8. Upgrade Keycloak to 26.4+ (`idp_link`, supported `UPDATE_EMAIL`), then link and unlink Google.
9. TOTP: on in the browser, off native.
10. Remove `accountConsoleUrl`, the console links and the unused `kc_action` calls.

## Limits to tell the owner

- Sign-in, turning TOTP on and linking Google cannot be native; each needs the browser by standard or by Keycloak.
- Re-importing the realm gives users new `sub` values and old `tb_users` rows return 409: create the client on the
  running realm.
- The Account REST API (`/realms/{realm}/account`) is undocumented and internal to the account console: not used.
- Owning passwords, email and sessions moves rate limiting, account-probing defence, audit and notification mail
  to our backend.
- Unverified before step 2: password policy on admin reset, the `sid` claim in our tokens, listing endpoints for
  federated identities and credentials, whether `manage-users` covers sessions. Needs integration tests against a
  real Keycloak 26.2.

## Sources

- Keycloak 26.2.5 Admin REST API: https://www.keycloak.org/docs-api/26.2.5/rest-api/openapi.yaml
- Keycloak 26.2.5 Server Administration: https://www.keycloak.org/docs/26.2.5/server_admin/index.html
- Keycloak 26.4.0 release: https://www.keycloak.org/2025/09/keycloak-2640-released
- Keycloak 26.3.0 release: https://www.keycloak.org/2025/07/keycloak-2630-released
- Token exchange: https://www.keycloak.org/securing-apps/token-exchange
- Earlier sign-in research (RFC 8252, RFC 9700, JWT grant): [mobile native auth research](../2026-12-05-mobile-native-auth/research.md)
