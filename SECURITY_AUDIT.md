# Security audit: admin frontend

Date: 2026-11-23

## Findings and changes

- **Bearer token could be sent to a caller supplied absolute URL (high):** the shared Axios client attached the in-memory access token without checking the request origin. Requests that resolve to a different origin are now rejected before the authorization header is attached. Regression tests cover relative, same-origin, cross-origin, and malformed URLs.
- **Raw authentication error details shown in the login UI (moderate):** login, Telegram 2FA, TOTP, and resend failures now use localized generic messages based on known status codes. Backend exception text and stack details are not rendered. Password inputs remain `type="password"` with `autocomplete="current-password"`.
- **Protected API authorization failures were conflated with expired sessions (moderate):** a 403 on an ordinary protected API request previously cleared local auth and redirected to login, even though 403 can mean the signed-in admin lacks permission. Only 401 now attempts the refresh-cookie flow; repeated 401 or a refresh response of 401/403 clears auth and redirects. Ordinary 403 responses preserve the session and are returned to the page as authorization errors. Expected failures from public auth endpoints are excluded from refresh handling.
- **Telegram sign-in and authenticator enrollment were presented as one 2FA state (moderate):** the backend requires authenticator TOTP enrollment before exposing administrative routes, even after Telegram sign-in. The frontend now checks the authenticated account's TOTP status and shows an in-place setup screen until the account enables TOTP and acknowledges saving its one-time recovery codes. The setup gate is scoped per administrator ID and does not redirect to login or profile.
- **A pending refresh could restore an access token after logout (moderate):** proactive and 401-triggered refreshes are invalidated when the current authenticated session is cleared. A regression test covers logout during an in-flight 401 refresh and checks that the original request is not retried.
- **The frontend admin guard accepted any non-empty `adminRole` (moderate):** the guard now allows only the four roles defined by the client contract (`SUPER_ADMIN`, `ADMIN`, `MODERATOR`, `SUPPORT`), and the same helper is used by auth initialization and `useAuth`. Tests cover each allowed role plus missing, buyer, malformed and unknown roles. This is only a client-side UX guard; the backend must still authorize every protected operation.
- **Login and protected routes used a weaker role check than auth initialization (moderate):** all password, 2FA and TOTP login paths now use the shared allowlist helper; `ProtectedRoute` rejects any user the helper does not recognize. API-origin validation also now receives the actual local-runtime flag, allowing local HTTP origins only in local development. Regression check: `pnpm exec vitest run src/lib/axios.test.ts src/lib/apiOrigin.test.ts src/hooks/useAuth.test.ts src/pages/system/SecurityAccessPage.test.tsx` passed (4 files, 52 tests); full `pnpm test` passed (54 files, 234 tests).

## Existing controls reviewed

- The access token is held in the in-memory Zustand store. Backend source sets the refresh cookie `HttpOnly`; in production it also sets `Secure` and `SameSite=None`, with trusted-origin checks on refresh. Local source inspection does not verify the flags actually returned by the deployed service. An XSS in the admin origin can still act as the signed-in user or access an in-memory token while the page is open.
- Startup auth initialization requests a fresh access token from `/auth/refresh` and validates it with `/auth/me` before setting the user as authenticated. Protected routes also check admin role client-side; these checks are only UX guards and do not replace backend authorization.
- `apiOrigin.ts` validates configured API origins and requires HTTPS for non-local production origins.
- A source scan found no `console.log` calls or `dangerouslySetInnerHTML` in `src`. Local/session storage usage found in source is for UI preferences, navigation state, and selected user IDs; the login page removes the legacy remembered-email entry.
- The Staff route has a frontend super-admin role gate. The Security Access page uses more granular checks for individual actions. In the local backend source, staff endpoints and webhook endpoints require SUPER_ADMIN. Security-policy and incident reads require ADMIN or SUPER_ADMIN, while writes require SUPER_ADMIN. `pnpm --dir apps/api test -- src/modules/admin/__tests__/staff.routes.test.ts src/modules/admin/security-policies.test.ts src/modules/admin/webhooks-secret-security.test.ts` passed 12 tests in 3 files. Those tests cover selected cases, not every endpoint or deployed configuration.
- Backend source configures 20 password-login and 20 Telegram-code verification attempts per 15 minutes using derived rate-limit keys; TOTP routes have separate limits. `pnpm --dir apps/api test -- src/modules/auth/rate-limit-key.test.ts` passed 3 key-generation tests. Actual rate-limit enforcement and the deployed configuration have not been tested under traffic.

## Dependency audit

- Full dependency-tree audit: `pnpm audit` — **PASS**, exit code 0, `No known vulnerabilities found` (2026-11-23). Production-only check `pnpm audit --prod` also reported no known vulnerabilities.

## Remaining limitations

- Authorization of other backend endpoints, refresh-cookie `Secure`/`HttpOnly`/`SameSite` attributes, rate limiting under real traffic, and deployed behavior were not verified here.
- Ordinary 403 authorization errors preserve the client session. Backend refresh 403 still clears auth because it indicates the refresh session could not be restored. Verify deployed endpoint semantics before treating this client behavior as production proof.
- Frontend role checks can be bypassed by a user controlling their browser; every sensitive operation must be independently authorized on the server.
