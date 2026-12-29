-- One-time, allowlisted first-super-admin bootstrap.
-- Only the server-side service role can execute this function. The function
-- independently checks the Auth user's confirmed email and serializes attempts.

create or replace function public.bootstrap_first_super_admin(
  p_user_id uuid,
  p_email text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  auth_email text;
  auth_email_confirmed_at timestamptz;
  new_role_id uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(20261229, 50000);

  if p_user_id is null or p_email is null or pg_catalog.length(pg_catalog.btrim(p_email)) = 0 then
    raise exception 'Invalid bootstrap identity' using errcode = '22023';
  end if;

  select u.email, u.email_confirmed_at
    into auth_email, auth_email_confirmed_at
  from auth.users u
  where u.id = p_user_id;

  if not found
     or auth_email_confirmed_at is null
     or pg_catalog.lower(pg_catalog.btrim(auth_email)) <> pg_catalog.lower(pg_catalog.btrim(p_email)) then
    raise exception 'A matching email-confirmed Auth user is required'
      using errcode = '42501';
  end if;

  if exists (
    select 1 from public.user_roles
    where role = 'super_admin' and revoked_at is null
  ) then
    raise exception 'First super administrator has already been bootstrapped'
      using errcode = '23505';
  end if;

  insert into public.user_roles (user_id, role, granted_by, reason)
  values (p_user_id, 'super_admin', null, 'Initial super administrator bootstrap')
  returning id into new_role_id;

  insert into public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  values (
    p_user_id,
    'role.bootstrap_first_super_admin',
    'user_roles',
    new_role_id,
    pg_catalog.jsonb_build_object('role', 'super_admin', 'method', 'allowlisted_verified_email')
  );

  return new_role_id;
end;
$function$;

revoke all on function public.bootstrap_first_super_admin(uuid, text) from public, anon, authenticated;
grant execute on function public.bootstrap_first_super_admin(uuid, text) to service_role;
