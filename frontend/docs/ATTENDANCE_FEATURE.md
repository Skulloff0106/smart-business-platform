# Attendance feature

## Database migration

Apply `database/migrations/004_attendance_schema.sql` to the existing `smart_business` database once, after migrations 001–003.

For a local MySQL client, run:

```sql
SOURCE /path/to/database/migrations/004_attendance_schema.sql;
```

The migration creates the business-scoped `attendance` table. It does not modify existing tables or records.

## API

All endpoints require the existing Bearer token and business membership.

- `GET /api/businesses/{businessId}/attendance?date=YYYY-MM-DD`
  - Owner/Manager: returns all business members for the selected date.
  - Employee: returns only their own record.
- `POST /api/businesses/{businessId}/attendance/check-in`
  - Body: `{"date":"YYYY-MM-DD"}`. Records the authenticated user's check-in.
- `POST /api/businesses/{businessId}/attendance/check-out`
  - Body: `{"date":"YYYY-MM-DD"}`. Records the authenticated user's check-out.
- `POST /api/businesses/{businessId}/attendance/mark`
  - Owner/Manager only.
  - Body: `{"user_id":1,"date":"YYYY-MM-DD","status":"PRESENT","notes":null}`.
  - Status values: `PRESENT`, `ABSENT`, `LATE`, `ON_LEAVE`.

Attendance records are unique per business, employee and date. Check-in/check-out actions always apply to the authenticated user; users cannot submit another employee's ID for those actions.
