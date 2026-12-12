# Project State

Last updated: December 10, 2026.

## Current Phase

Account creation verification: `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:i18n`, and `node tests/edit-user-schema.cjs` passed. Live Supabase account creation and role authorization still require manual testing. No new migration is required.

Historical proposals: renamed the Word and PDF files, removed the old pharmacy logo, and updated proposal generators and embedded diagram titles. The university emblem was retained.

Branding update: the app now displays Pharmacy Management System and no longer displays the former logo or serves branded app icons. Demo seed settings use a generic pharmacy name. Existing saved pharmacy settings are unchanged.

Header search update: the search button is narrower and uses a shorter label in all supported languages.

Language selector appearance update: the sign-in, recovery, and signed-in
headers use the shared dropdown style with a language icon.

The system supports English, Afghan Farsi (Dari), and Pashto through next-intl. Staff can switch languages on sign-in, recovery, and signed-in screens. The browser remembers the selection. Dari and Pashto use right-to-left layouts. Dates keep the Gregorian calendar, and displayed times use Kabul time.

Settings layout update: removed an empty desktop users table column and constrained the action column so the Edit button sits at the right edge.

Login password visibility: select the eye button to show or hide the password while signing in.

Password recovery: users can request a recovery email and set a new password. Add each deployment URL ending in `/auth/callback` to Supabase Authentication redirect URLs and configure email delivery. Open the link in the same browser. No database migration is required.

Staff account editing: Admins can edit name, email, password, and active status, and change roles. Apply `202612040003_edit_staff_accounts.sql` and configure the server-only service-role key for email and password changes. Admins cannot deactivate themselves.

Staff account creation: active Admins can create accounts in Settings with a name, email, password, and role. This requires the server-only service-role key and the existing profile trigger and role-change migration.

Sale attribution update: sales history and sales reports show and search the recorded seller; CSV and PDF sales exports include the seller. Apply migration `202612040002_sale_sellers.sql` before deployment.

Medicine category filter update: the Medicines category dropdown includes a search field for finding categories.

Medicine unit update: Admins and Pharmacists can select a counting unit and add shared unit types from the medicine form. Existing medicine unit values remain unchanged.

Medicine form update: Admins and Pharmacists can add a category beside the category dropdown without leaving the medicine form.

Phase 24 complete: cross-device reliability hardening for cached deployments, restricted browser storage, transient network failures, older JavaScript and CSS support, and application-level error recovery.

The core single-branch Pharmacy Management System MVP is feature-complete and ready for controlled deployment after the release checklist is completed.

## Current Branch

- `main`
- Latest commit before this phase: `646ac82` - fixed `DOCUMENTATION.md`
- Current uncommitted changes: Phase 24 reliability fixes and documentation

## Completed Work

- Translated screens, printed and downloadable receipts, and CSV/PDF reports. CSV amounts and dates retain machine-readable formatting. Arabic-script PDF text uses browser shaping and is rendered as an image.
- Dialogs stay open when clicking outside or pressing Escape; use their buttons to close them.
- Role-based authentication and access for Admin, Pharmacist, and Cashier.
- Medicine catalog, category management, batch-aware inventory, low-stock, and expiry warnings.
- POS with FEFO allocation, atomic sale completion, receipts, and PDF output.
- Supplier management, purchase orders, and atomic delivery receiving.
- Dashboard, reports, CSV/PDF export, global search, filtering, and pagination.
- Pharmacy settings and protected Admin user-role management.
- Responsive app shell, persistent light/dark mode, and cashier-first navigation.
- Automatic one-time recovery when a device has stale Next.js assets after deployment.
- Safe theme behavior when browser storage is blocked or unavailable.
- Selective retry and reconnect recovery for transient client data-loading failures.
- Global error and not-found recovery pages, plus CSS color fallbacks for older browsers.
- Replaced unsupported `Array.prototype.toSorted()` and `.at()` calls with broadly compatible equivalents across navigation, inventory, suppliers, purchases, sales, dashboard, and reports.
- Deployment, manual QA, staging evidence, client guide, data-flow diagrams, ERDs, and university proposal documents.

## Recently Changed Files

- `components/ui/dialog.tsx` and `components/ui/confirm-dialog.tsx` prevent accidental dismissal of dialogs.
- `app/layout.tsx` detects stale or missing Next.js chunks and performs one controlled refresh.
- `components/providers/theme-provider.tsx` tolerates unavailable browser storage.
- `components/providers/query-provider.tsx` retries transient network failures and refetches after reconnection.
- `app/global-error.tsx` and `app/not-found.tsx` provide recovery screens.
- `app/globals.css` includes legacy color fallbacks before OKLCH values.
- List sorting and dashboard array access no longer depend on newer JavaScript array methods that fail in older mobile browsers and webviews.
- `PROJECT_STATE.md` and `docs/CLIENT_GUIDE.md` document the changes.

## Database and Schema

Tables:

- `profiles`, `medicine_categories`, `medicine_units`, `suppliers`, `medicines`
- `inventory_batches`, `sales`, `sale_items`
- `purchase_orders`, `purchase_order_items`, `inventory_adjustments`
- `app_settings`

View and protected workflows:

- `medicine_inventory_summary`
- RPCs for sale completion, purchase creation/status/receiving, and user-role changes.

Migrations, all required in filename order:

1. `202606180001_initial_schema.sql`
2. `202606190001_complete_sale_rpc.sql`
3. `202606190002_purchase_order_workflow.sql`
4. `202606190003_admin_settings.sql`
5. `202606190004_production_hardening.sql`
6. `202612040001_medicine_units.sql` (apply before deploying the medicine unit update)
7. `202612040002_sale_sellers.sql` (apply before deploying the sale attribution update)
8. `202612040003_edit_staff_accounts.sql` (apply before deploying account editing)

The medicine units migration seeds common units and copies existing medicine unit values. `supabase/seed.sql` contains reset/demo data; it is not a production migration.

## Environment Variables

Required:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only, required for staff email and password changes)

Legacy alternative: `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Configure one public key, not both. The service-role key is used only by the server-side account editing action; no application URL is required. See `.env.example`.

## Security and RLS Status

- Supabase CLI 3.5.0 is installed on this computer and the project has CLI configuration. The current session's access token was rejected; authentication and remote migration history still need verification.
- RLS and role-aware route/UI guards are implemented.
- Inventory, sales, purchase, and adjustment mutations use protected transactional RPCs; direct browser writes are removed.
- Profile creation is handled by an Auth trigger; role changes use the protected `change_user_role` RPC, with self-role changes blocked.
- Master records are deactivated instead of hard-deleted from the browser.
- Batch numbers are case-insensitively unique per medicine; purchase expected dates cannot be in the past.
- Staging verification on June 19, 2026 recorded successful role, RLS, FEFO, concurrency, rollback, receiving, receipt, report, export, and responsive checks. Reconfirm this before a production release.

## Documentation Status

Current and maintained:

- `docs/CLIENT_GUIDE.md` - beginner user and maintenance guide.
- `docs/DEPLOYMENT.md` - Supabase and Vercel deployment process.
- `docs/MANUAL_QA_CHECKLIST.md` and `docs/STAGING_QA_RESULTS.md` - QA evidence.
- `docs/diagrams/` and `docs/new docs/` - editable DFD and ERD sources and exported diagrams.
- `docs/final proposal/` - monograph proposal deliverables.

## Known Issues and Constraints

- Fluent review of Dari and Pashto pharmacy terminology and a live Supabase recovery email check remain release requirements. Supabase recovery email text comes from the existing Supabase template.
- Production deployment remains conditional on completing the release checklist with separate Admin, Pharmacist, and Cashier accounts.
- Reports are client-aggregated from RLS-protected operational data; high-volume deployments may need server/database reporting and pagination.
- No automated test suite is currently configured; validation relies on lint, type-checking, production builds, and the manual QA checklist.
- The application targets browsers supported by Next.js 16. Extremely old browsers and obsolete embedded webviews cannot be guaranteed; use a current Chrome, Edge, Firefox, or Safari release.

## Latest Test and Build Status

Branding update: lint, typecheck, localization tests, and production build passed on December 10, 2026; visual checks remain pending. Historical proposal documents, previews, and generators now use the generic name and omit the former pharmacy logo; document render verification is pending because LibreOffice is unavailable.

Header search update: lint, typecheck, localization tests, and production build passed on December 5, 2026. Signed-in visual verification is pending.

Language selector update: lint, typecheck, and production build passed. Mobile browser checks
covered English, Dari, Pashto, and language persistence on password recovery.

Localization verification passed on December 5, 2026. Commands included `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:i18n`, and the account schema check. Chrome verification with a local Supabase fixture covered language persistence, desktop and mobile layouts, role access, recovery callbacks, retaining an in-progress sale, and localized receipt and report exports. This feature needs no database migration or new environment variable.

Settings layout update: lint, typecheck, and production build passed on December 4, 2026; signed-in visual verification is pending.

Login password visibility: lint, typecheck, and production build passed on December 4, 2026; browser verification is pending.

Password recovery: lint and typecheck passed; production build and live email verification are documented below.

Staff account editing: lint, typecheck, production build, and schema checks are recorded after implementation; live Supabase authorization and account changes require manual verification.

Staff account creation is not implemented in the current code.

Sale attribution update: lint, typecheck, and production build passed on December 4, 2026; signed-in role and migration verification remain pending.

Medicine category filter update: lint, typecheck, and production build passed on December 4, 2026; signed-in manual verification is pending.

Medicine unit update: lint, typecheck, and production build passed on December 4, 2026; signed-in database verification is pending.

Medicine form update: `npm run lint`, `npm run typecheck`, and `npm run build` passed on December 4, 2026. Manual category creation remains to be checked with a signed-in account.

Passed on December 4, 2026: `npm run lint`, `npm run typecheck`, and `npm run build`.

Passed on August 4, 2026:

- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `git diff --check`

## Next Recommended Step

Have fluent Dari and Pashto speakers review the localized workflows and exports. On staging, verify a real password recovery email and check a printed receipt in both languages.

Configure Supabase recovery redirects and email delivery, then test recovery with a real staff account.

Configure the server-only service-role key and verify account creation and role restrictions with separate staff accounts.

Apply the sale sellers migration and verify seller names, searches, exports, and role access with separate staff accounts.

Apply the medicine units migration and verify unit creation and selection with Admin and Pharmacist accounts.

Deploy Phase 24 to Vercel, then test the deployed URL on the previously affected devices. Open it once normally, once in private browsing, switch themes, disconnect/reconnect the network, and verify role-specific navigation with Admin, Pharmacist, and Cashier accounts.
