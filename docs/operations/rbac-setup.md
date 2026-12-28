# Admin RBAC setup

## Required server environment

Configure these values in the deployment environment (never commit real values):

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Supabase publishable key.
- `SUPABASE_SECRET_KEY`: Supabase secret key, server-only. Never prefix it with `NEXT_PUBLIC_`.

The secret key is used only by the server-side role-management API. If it is missing, role-management endpoints fail closed with HTTP 503. Passenger-facing public pages must not depend on it.

## Apply the migration

Review and apply `supabase/migrations/20261229020000_admin_rbac_audit.sql` through the project's normal migration workflow. Do not run it against production until the migration has been reviewed and a current backup/rollback plan exists.

## Create the first super administrator

1. Create the first operator account using the approved Supabase Auth sign-in/invitation process.
2. In Supabase Dashboard → Authentication → Users, copy that account's UUID.
3. In the SQL Editor, replace the placeholder below with that exact UUID and execute it as a trusted project operator:

```sql
insert into public.user_roles (user_id, role, reason)
values ('REPLACE_WITH_AUTH_USER_UUID', 'super_admin', 'Initial administrator bootstrap');
```

Never let public signup, browser-supplied metadata, or a user-editable profile assign an admin role. Do not expose SQL Editor access to ordinary admins.

## Roles

- `super_admin`: all permissions, including role assignment/revocation.
- `admin`: operational management, publishing and audit read access, but cannot grant roles.
- `timetable_editor`: edit timetable data; cannot publish.
- `tracking_operator`: submit/review tracking observations; cannot publish public positions.
- `data_reviewer`: review read-only reference data and moderate reports.
- `support_agent`: limited passenger support read access.

The `admin` and `super_admin` roles also have the `ads:manage` permission for structured AdSense/custom ad placement settings. Raw HTML/JavaScript is not accepted.

Role changes are written to `admin_audit_logs`. The last active super administrator cannot be revoked through the API. A super administrator cannot grant or revoke their own assignment through the API.

## Security notes

- Authorization is checked on the server for each protected page/API request. Hiding a UI control is not a security boundary.
- The user's own role rows are readable through RLS; clients cannot insert, update, or delete role assignments.
- Audit logs and privileged data access are server-only.
- Supabase Auth's own rate limits should be configured and monitored for sign-in. Add a distributed rate limiter before exposing high-volume public mutation endpoints.
- Admin mutation routes require a same-origin request. Deploy behind HTTPS.
- Do not store passwords, access tokens, secret keys, passenger GPS or unnecessary personal data in audit metadata.
- Configure MFA for privileged accounts in Supabase Auth before enabling production admin operations.
- Preview and Production should use separate Supabase projects where possible.
