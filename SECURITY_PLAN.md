# Admin host access-control plan

Date: 2026-11-26

## Current verified setup

- The admin repository is configured as a Vercel static deployment (`vercel.json`); the configured rewrites serve `/index.html` for application routes.
- `X-Robots-Tag` is configured for all responses from this admin Vercel project. The main storefront is a separate repository/project and is not in scope here.
- `src/components/ProtectedRoute.tsx` redirects after the SPA loads and `useInitAuth` attempts to refresh the session in the browser. This does not prevent an unauthenticated client from receiving the static SPA shell and JavaScript assets.
- The refresh credential is an HttpOnly backend cookie. Access tokens are held in browser memory. Startup refresh calls `/auth/csrf` and `/auth/refresh`; refresh rotates session credentials, so calling it as a side effect of every HTML GET is not a safe read-only edge check. `/auth/me` currently relies on a bearer access token unavailable to the edge before the SPA starts.

## Proposed server-side gate (not implemented)

1. Confirm the production admin hostname and Vercel project/domain mapping with the operator.
2. Provide a read-only backend session-validation operation that can validate the existing HttpOnly session cookie without rotating it and returns only an authorization status. Define cookie, CSRF/origin, expiry, and failure behavior explicitly.
3. Add a Vercel edge/middleware gate for HTML document requests on the admin host: permit `/login` and required static/auth resources; redirect unauthenticated protected document requests to `/login`; allow valid admin sessions. Keep backend authorization on every protected API endpoint as the authoritative data guard.
4. Verify anonymous and authenticated document requests, login/refresh/logout, static chunks, deep links, and role restrictions in a staging deployment before production rollout.
5. Roll back by reverting the edge gate while retaining the independent no-index metadata and headers.

## Approval boundary

No production domain, Vercel middleware, nginx configuration, or backend API was changed in this pass. Implementing the gate requires the read-only validation contract above and explicit review of the deployment-specific routing. Do not treat `robots.txt`, meta robots, or `X-Robots-Tag` as access control.
