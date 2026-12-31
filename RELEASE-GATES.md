# V9 release gates

This is a deployment candidate, NOT a certified public release.

## Implemented and checked
- 14 dated online catalogue quotes, with source links and whole-pack sizes. Select Online to use them. Other items and all physical markets retain explicitly unverified legacy estimates. No live price feed. Prices and stock can change; delivery excluded. Some source pages do not state stock location or delivery fees.
- Password reset flow (requires RESEND_API_KEY, MAIL_FROM and APP_ORIGIN). Reset tokens are hashed, expire in 30 minutes and invalidate sessions. No email verification at registration yet. Configure a verified sender and test actual delivery before enabling public accounts. The response deliberately does not disclose whether an account exists. Without mail configuration no email is sent.
- `npm run backup` creates a consistent SQLite snapshot and checks integrity. Set DATA_DIR to the app's directory; optionally BACKUP_DIR. Schedule on the host and securely copy off-host. No scheduler, retention, encryption or restore drill is automatically configured. Restrict access to backups (they contain personal data).
- Health endpoint `/api/health`; unit tests and syntax checks run locally.

## Still required before public launch
1. Independent allergen/recipe review, cross-contact procedures and verified product labels. The app cannot guarantee allergy safety.
2. Verify remaining prices and purchase units in each market, including local small portions. Online catalogue prices are not market quotes. Some legacy units (e.g. paste and seasoning) need recipe-level audit.
3. Culinary test all 177 named entries, including serving combinations, quantities, storage and preparation. No claim of culinary verification.
4. Configure and test email delivery and password reset; add email verification, distributed rate limiting, security review and abuse protection. Use HTTPS, exact APP_ORIGIN, secure secrets and persistent storage. Configure proxy logs not to record reset tokens or query strings.
5. Schedule backups, encrypt and retain off-host copies, test restoration; configure monitoring and alerts.
6. Real-device mobile, accessibility and cross-browser end-to-end tests; privacy policy, terms and Ghana data protection review.
7. Deploy and verify on chosen host. GitHub Pages alone cannot run the Node/SQLite backend. The Cloudflare Workers/D1 version is in `src/worker.mjs`; see README.md.
