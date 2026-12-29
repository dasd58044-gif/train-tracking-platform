# First Super Admin bootstrap

This is a one-time, verified-email bootstrap. It does not create Auth accounts and it never trusts browser metadata for authorization.

## Before deployment

1. Create the intended operator account in Supabase Authentication using the account owner's own email.
2. Complete Supabase email verification and sign in at `/admin/login`.
3. In the Vercel Production environment, set `INITIAL_SUPER_ADMIN_EMAIL` to that exact verified email address (lowercase recommended).
4. Ensure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and server-only `SUPABASE_SECRET_KEY` are configured.
5. Deploy this release and apply the migration `20261229050000_first_super_admin_bootstrap.sql`.

## Run the bootstrap

While signed in as the allowlisted, email-confirmed user, send a same-origin POST request to `/api/v1/admin/bootstrap`. The request has no body and does not accept a user ID or role from the browser. A successful response creates the first `super_admin` assignment and audit record.

The database function independently checks the Auth user UUID, confirmed email, and absence of an active super administrator. An advisory transaction lock serializes concurrent attempts. Only `service_role` can execute the function. Once the first active super administrator exists, every further bootstrap attempt is rejected.

After successful bootstrap, remove `INITIAL_SUPER_ADMIN_EMAIL` from the Production environment and redeploy. Normal role assignment must then happen through the audited Super Admin role-management interface.

## Security

- Never share passwords, OTPs, recovery codes, publishable/secret keys, or session cookies in chat.
- Never put `SUPABASE_SECRET_KEY` in a `NEXT_PUBLIC_*` variable.
- Do not use user-editable Auth metadata to grant privileges.
- Configure MFA for the privileged account before opening production admin operations.
