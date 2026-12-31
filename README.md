# ChopPlan Ghana V10 — Cloudflare edition

This version serves the existing mobile web app and API from one Cloudflare Worker, with D1 for accounts, sessions, profiles and password reset tokens. The library now contains 178 recipe entries, including quick spaghetti, instant-noodle and ramen-style meals. The live app is deployed at https://chopplan-ghana.chopplan-ghana.workers.dev.

## Deploy
1. Install Node.js 22.13+ and run `npm install` in this folder.
2. Run `npx wrangler login` and authorize your Cloudflare account.
3. Run `npx wrangler d1 create chopplan-ghana`. Copy the database ID into `wrangler.jsonc` in place of `REPLACE_WITH_D1_DATABASE_ID`.
4. Run `npm run db:migrate` to create the remote tables. Skip this for the existing `chopplan-ghana` database: its tables were created without migration history, so the command would fail.
5. For password reset, verify a sending domain with Resend, then run `npx wrangler secret put RESEND_API_KEY` and `npx wrangler secret put MAIL_FROM` (e.g. ChopPlan <no-reply@your-verified-domain>). Never commit secrets. Without these, reset requests do not send email.
6. Run `npm run deploy`. Wrangler prints the public HTTPS URL. Test registration, login, sync, logout, password reset and mobile planning on that URL.

For local development: `npm install`, `npx wrangler d1 migrations apply chopplan-ghana --local`, then `npm run dev`. Local development may require HTTPS for Secure cookies; use a secure preview for full authentication testing. `npm test` runs recipe checks and a local Worker integration smoke test using a SQLite D1 adapter, not the actual Cloudflare runtime.

## Important limitations
- No existing SQLite user data is automatically imported. This is a fresh D1 database. Do not delete the old database; a separate migration is needed if it contains real accounts.
- V9 SQLite password hashes use scrypt; V10 uses versioned PBKDF2. Existing users cannot sign in without a migration/reset plan. Do not import hashes as-is.
- Password reset requires a verified Resend sender and real delivery testing. Registration does not verify email ownership.
- Rate limiting uses D1 per IP and route, plus per account on login; expired rate-limit rows and sessions should be periodically cleaned up. Configure monitoring, retention, backups and abuse protection before public launch.
- Prices are estimates except dated catalogue quotes; allergy screening is not a safety guarantee. Check ingredients and cross-contact.
- Review RELEASE-GATES.md before launch. Local tests do not establish production readiness or free-tier capacity. Cloudflare and Resend limits and charges depend on account settings.

## V11 interface and images
- Photos live in `public/img/`; `public/images.mjs` assigns one to each recipe by its position in `data.json`. If you add or reorder recipes, update it too (`npm test` checks the count and files).
- Second value per entry: 1 = photo shows the dish; 0 = similar dish or illustration (the app labels these). Replace them with real photos of your own when you have them.
- Food photos were upscaled from roughly 356px originals. Ingredient thumbnails were cropped from the dish photos and design mockups.
