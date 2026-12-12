# Pharmacy Management System: Client Guide

The app is called Pharmacy Management System. Your pharmacy name on receipts is managed in Settings; existing saved names are not changed by an app update.

## What This System Does

The system helps one pharmacy manage medicines, stock, suppliers, purchase orders,
sales, expiry warnings, low-stock warnings, and basic reports. It does not
manage prescriptions, patient records, insurance, accounting, loyalty points,
or multiple branches.

## Change the Language

Use the language list on the sign-in or password recovery page, or in the top
bar after signing in. Select the language icon and choose **English**, **فارسی**,
or **پښتو**. The browser
remembers your choice, and you can switch languages during a sale without
losing items in the cart.

Dari and Pashto screens read right to left. The app uses the Gregorian calendar
and your pharmacy's configured currency. Date-picker controls follow your
browser's formatting. Receipts and reports use the language selected when you
print or download them. Names and notes appear as entered. PDFs render Dari and
Pashto text as images. Use CSV to copy report rows into a spreadsheet.

## Who Can Use It

| Role | Main access |
| --- | --- |
| Admin | Everything, including settings and staff roles. |
| Pharmacist | Medicines, stock, sales, suppliers, purchases, reports, and view-only settings. |
| Cashier | Sales and medicine availability only. |

Sign in with the email and password given by the Admin. Select the eye beside the password to show or hide it. Use **Sign out** before
leaving a shared computer. Cashiers open **Sales** first; Admins and Pharmacists
open the **Dashboard** first.

### Reset a Forgotten Password

1. On the sign-in page, select **Forgot password?** and enter your account email.
2. Check your email and open the recovery link in the same browser where you requested it.
3. Enter and confirm a new password of at least eight characters, then sign in.
4. If the link expires or does not work, request a new one. Ask an Admin if the email does not arrive.

## Daily Work

Open windows stay open when you click outside them or press Escape. Use the X,
Close, or Cancel button to dismiss one. Saving or confirming also closes the
window when the action succeeds.

### Dashboard

Use the Dashboard to check today's sales, active medicines, low stock, and
expiry warnings. Open an alert or list item to investigate it.

### Add or Update a Medicine

1. Open **Medicines** and select **Add medicine**.
2. Enter the brand name, generic name, category, unit, barcode or SKU if used, price,
   and reorder level.
3. If the category is missing, select the plus button beside **Category**, add
   it, then select it from the category list. Your medicine details stay in place.
4. Select the unit used to count and sell the medicine, such as a tablet, strip,
   box, or bottle. If it is missing, use the plus button beside **Unit** to add it.
   The new unit is shared with other staff and selected automatically.
5. Save. New medicines have zero stock until a delivery is received.

Use search and filters to find medicines. Open **All categories** and type in
**Search categories** to find a category, then select it. Select **Clear** to
reset the filters. Deactivate a medicine instead of
deleting it. Cashiers can view medicine availability but cannot change it.

### Manage Stock and Expiry

Stock is added by receiving a purchase order. Each received item needs a batch
number and expiry date. The system sells the earliest-expiring valid batch
first. Check Dashboard warnings and the **Medicines** filters every day. Do not
sell expired stock.

### Process a Sale

1. Open **Sales**, search by medicine name, barcode, SKU, or batch number.
2. Add items and set the quantity. The system prevents quantities above stock.
3. Apply a sale discount only when approved, choose the payment method, and
   complete the sale.
4. Print or download the receipt PDF if needed, then select **Start next sale**.

Completed sales deduct stock automatically. A Cashier sees only their own sales
history; Admins and Pharmacists can see the wider sales history. The **Sold by**
field shows who completed each sale. Search by their name to find their sales.

### Suppliers and Purchase Orders

Open **Suppliers** to add or edit supplier contact details. Keep only active
suppliers available for new orders.

Open **Purchases** to create a draft order. Add medicines, quantities, costs,
and intended selling prices. Mark it **Ordered** when sent to the supplier.
When stock arrives, open the order and confirm delivery once, entering a batch
number and expiry date for every item. Delivery adds stock and cannot be
received twice.

### Low Stock and Expiry Warnings

Use the Dashboard and Medicines filters to review low stock, expired items, and
items expiring soon. Reorder low stock through a purchase order and remove
expired medicine from saleable stock according to your pharmacy procedure.

## Reports and Exports

Open **Reports** and select Sales, Inventory, Expiry, or Purchases. Set the
date range or filters, review the totals, then use **CSV** for Excel or **PDF**
for a printable report. Exports contain the currently visible filtered data.
The sales report and its exports include **Sold by**. Search for a staff name
to see their sales.

## Search and Lists

Use the page search box to find names, receipts, batches, or suppliers. The
header search can find records allowed for your role. Clear filters if a record
appears missing. Use sorting, page controls, or a larger row count for long
lists.

## Settings

Only Admins can edit pharmacy name, address, phone, currency, receipt message,
and expiry-alert period. Pharmacists can view these settings. Admins can edit staff accounts and change another staff member's role; they cannot change their own role or deactivate themselves.

To create a staff account, open **Settings**, select **Create account**, enter the name, email, and a password of at least eight characters, choose a role, and save. Share the password securely. The new account can sign in immediately. To edit an account, open **Settings**, select **Edit** beside the user, update the name, email, status, or enter a new password, and save. Leave the password blank to keep it unchanged. Use the role selector to change another user's role. Inactive staff cannot access pharmacy data; reactivating them restores access. Share new passwords securely. Email and password changes require the server-only service-role key.

## File Uploads

File uploads are not part of the current system. Do not upload pharmacy
documents or store credentials in the application. Ask a developer before
adding a document workflow.

## Simple Maintenance

- Review low-stock and expiry warnings daily.
- Receive every supplier delivery through its purchase order.
- Use separate accounts for each staff member and remove access when staff leave.
- Back up and protect the Supabase project as described in `docs/DEPLOYMENT.md`.
- Apply updates only after a backup and the relevant checks in
  `docs/MANUAL_QA_CHECKLIST.md`.

## Deployment or Redeployment

The technical owner should follow `docs/DEPLOYMENT.md`. The live site needs:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy anon key, not both)
- `SUPABASE_SERVICE_ROLE_KEY`, a secret server-only key needed to create staff accounts and change staff email addresses and passwords

In Supabase Authentication URL Configuration, add the site address followed by `/auth/callback` to the allowed redirect URLs for each environment. Configure working email delivery and test a recovery email. The recovery email template must use the standard confirmation URL.

Before going live, apply all Supabase migrations in order, create Admin,
Pharmacist, and Cashier test accounts, and complete the manual QA checklist.
Keep the service-role key secret: configure it only as a server environment variable, never with a `NEXT_PUBLIC_` prefix or in source code.

## Common Problems

| Problem | What to do |
| --- | --- |
| Cannot sign in | Check the email and password. Ask an Admin to confirm the account is active. |
| Cannot edit a record | Check your role. Cashiers have read-only medicine access. |
| No stock is shown | Receive the relevant purchase order with a batch and expiry date. |
| Cannot complete a sale | Refresh the POS. Another sale may have used the available stock. |
| Cannot receive an order | It must be **Ordered**, not cancelled or already delivered. |
| A report is empty | Check its dates, filters, and your role permissions. |
| PDF or CSV does not download | Allow downloads or pop-ups in the browser and try again. |
| Permission denied | Do not disable security settings. Ask an Admin to check the active role. |
| Page not found after an update | Return to Pharmacy Management System from the message shown. The app now refreshes stale update files automatically. |
| Failed to load or network error | Check the connection and select **Try again**. The app retries temporary failures and refreshes data after reconnection. |
| Error happens on only one device | Update that device's browser, close old app tabs, and reopen the live URL. Avoid obsolete in-app browsers or webviews. |

## Ask a Developer Before Changing

Do not change database tables, Supabase security/RLS policies, migration files,
environment variables, payment calculations, stock workflow rules, or user-role
permissions without developer help. These changes can expose data or make stock
incorrect.

## Future Upgrade Ideas

Useful future improvements include automated backups, high-volume server-side
reporting, approved document uploads, and further operational dashboards. Keep
future work within pharmacy operations and avoid patient records, prescriptions,
insurance, multi-branch management, loyalty programmes, full accounting, and
AI demand forecasting unless the product scope is formally changed.

## Change History

- **Header search update:** the search button is smaller and has a shorter label.

- **Languages** The app now offers English, Afghan Farsi (Dari), and Pashto, with translated screens, receipts, and reports.

- **Settings layout update:** the staff table uses its width without extra space after the Edit button.

- **Login update:** the eye button shows or hides the password.

- **Password recovery:** staff can request an email link and choose a new password.

- **Staff account creation:** Admins can create staff accounts in Settings.

- **Staff account update:** Admins can edit staff details and activate or deactivate accounts.

- **Sale attribution update:** sales history, sales reports, and sales exports show who completed each sale.

- **Medicine category filter update:** search the category dropdown to find a category quickly.
- **Medicine unit update:** choose a unit from the list or add a shared unit beside the dropdown.
- **Medicine form update:** categories can be added beside the category dropdown.
- **Dialog update:** windows no longer close from outside clicks or Escape.
- **Phases 0-9:** foundation, roles, catalog, inventory, dashboard, POS,
  suppliers, purchases, reports, search, and settings.
- **Phases 10-13:** security hardening, deployment guidance, release review,
  and staging acceptance.
- **Phases 14-23:** diagrams and proposal documents, application branding,
  cashier-first sales, demo data, dashboard refinement, dark mode, and sidebar
  account controls.
- **Phase 24:** improved cross-device reliability with stale-update recovery,
  safer private-browser behavior, temporary network retries, compatible list
  sorting, older-browser color fallbacks, and clearer error and page-not-found
  recovery screens.

## Branding Update (December 2026)

The app name is Pharmacy Management System, and the former logo has been removed from the app. Update your pharmacy name in Settings if your saved name needs changing.

Historical proposal files now use the Pharmacy Management System name. The university emblem is retained.
