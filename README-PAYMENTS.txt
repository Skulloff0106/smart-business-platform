# NEXORA Billing Payments Patch

This patch is based on `nexora-source-20261226-105729.zip` (26 Dec 2026, 10:57 IST).

## Included
- Cash, UPI and Card only for invoice payments.
- Full and partial payment recording using the existing `invoice_payments` table.
- Payment history endpoint and UI.
- Paid, partially paid, pending, overdue and cancelled display states.
- Outstanding balance and billing summary KPIs.
- Invoice due date, defaulting to 30 days after creation.
- Overdue status is calculated from `due_date` at read time; it does not require a scheduled job.

## Apply
1. Back up your database and current working tree.
2. Apply `database/migrations/005_invoice_due_dates.sql` once to the NEXORA database.
3. Copy the files in this ZIP into the project root, preserving paths.
4. Rebuild/restart the backend and frontend containers.

PowerShell (from the project root, after extracting this ZIP to a folder named `nexora-payment-patch`):

```powershell
Get-Content .\nexora-payment-patch\database\migrations\005_invoice_due_dates.sql | docker compose exec -T mysql sh -lc 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
Copy-Item .\nexora-payment-patch\backend\src\Controllers\InvoiceController.php .\backend\src\Controllers\InvoiceController.php -Force
Copy-Item .\nexora-payment-patch\backend\src\routes\invoice.php .\backend\src\routes\invoice.php -Force
Copy-Item .\nexora-payment-patch\frontend\src\api\services.js .\frontend\src\api\services.js -Force
Copy-Item .\nexora-payment-patch\frontend\src\features\billing\BillingPage.jsx .\frontend\src\features\billing\BillingPage.jsx -Force

docker compose up -d --build backend frontend
```

Do not run the migration more than once. It adds a column and index. The SQL will fail if `due_date` already exists; check `SHOW COLUMNS FROM invoices LIKE 'due_date';` first if you have made later schema changes.

## Notes
- Payment entry is currently manual recording only. No UPI gateway is connected and no payment is marked successful based on a client-side redirect.
- Overdue means an unpaid/partially-paid invoice whose due date is before the database server's current date.
- The existing payment table's historical `BANK_TRANSFER` / `OTHER` values are not deleted; the new UI and endpoint reject new methods other than Cash, UPI and Card.
- Test with a small invoice in a development database before using on live business data.
