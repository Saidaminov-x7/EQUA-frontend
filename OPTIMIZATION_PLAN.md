# Admin hardening follow-up plan

Updated: 2026-11-26

## Pre-auth route protection (blocked on design approval)

Production admin traffic goes directly to Vercel. There is no Nginx request path to configure, so the earlier Nginx `auth_request` example cannot protect this deployment. The existing Vite output is static and `vercel.json` cannot validate the HttpOnly session cookie by itself.

Before implementation, choose and verify a Vercel-compatible edge design that runs before static-file resolution. It must check the same HttpOnly cookie without rotating it, calling the mutating refresh flow, returning the SPA shell to anonymous requests, or caching a protected document. Required exceptions: `/login`, its JS/CSS and brand assets, `robots.txt`, and the existing same-origin auth API routes. A new backend `GET /auth/session-check` remains a candidate, but the current Argon2 session-hash validation cost and revocation behavior must be measured and reviewed first.

Acceptance tests must cover anonymous `/` and protected routes (redirect to `/login`, no SPA shell), valid session access, missing/expired/revoked/blocked sessions, login assets and auth endpoints, no cookie rotation or database writes, and no-store behavior. Test in a preview/staging deployment before production. Do not implement the endpoint or edge routing until the owner approves the selected Vercel design and its rollback.

## CSP and Trusted Types

The checked-in `vercel.json` does not define a Content-Security-Policy. The live response may be configured elsewhere, so first inspect response headers on the admin deployment and identify every script/style/connect/image/font origin. Do not replace an unknown policy or add `'unsafe-inline'` assumptions in this repository.

Trusted Types remains deferred. The Vite entry document has inline bootstrap/style content, and the React app uses runtime styles; adding `require-trusted-types-for 'script'` without browser testing may break rendering. Prototype a policy in a preview with CSP violation reporting and exercise login, route loading, charts, modals, and the fitting preview before enabling enforcement.

## Performance follow-up evidence needed

- Obtain the exact PSI JSON or Lighthouse report for the admin URL to map unused CSS and non-composited animation findings to concrete URLs/elements. The available workspace had only bundle-analysis and baseline artifacts.
- Keep page-level CSS splitting, critical-CSS inlining, and animation rewrites unplanned until those findings are tied to the actual document and element; broad changes may create FOUC or alter motion.
- Recheck production source-map delivery policy. Current Vite build emits maps in `dist`; if uploaded to Vercel, they may be publicly fetchable. For private diagnostics, use source-map upload plus deletion/exclusion from public deployment rather than exposing them.
