# Employee Management

Employee management is available to business Owners only.

## API
- `GET /api/businesses/{businessId}/employees`
- `POST /api/businesses/{businessId}/employees`
- `PUT /api/businesses/{businessId}/employees/{userId}`
- `POST /api/businesses/{businessId}/employees/import`
- `POST /api/businesses/{businessId}/employees/preview-xlsx` (multipart field: `file`)

All routes require a valid bearer token and Owner membership for the requested business. The backend accepts only `Manager` and `Employee` roles; Owner cannot be assigned through employee management.

## Import file format
CSV or `.xlsx`, with a header row containing `name` and `email`; `role` is optional and defaults to `Employee`. Imports are limited to 500 rows. The UI previews and validates rows before submitting. The API validates again, rejects duplicate/global existing email addresses, and creates each successful account and business membership transactionally.

New accounts receive a randomly generated temporary password. It is returned once in the creation/import response for the Owner to share privately. The downloadable import report deliberately excludes passwords. This project does not currently configure an email delivery service, so credentials are not emailed automatically.

## Excel support
The backend uses PHP `ZipArchive` and `DOMDocument` to read the first worksheet in `.xlsx` files. The backend image installs the PHP `zip` extension; rebuild the backend image after updating the Dockerfile.
