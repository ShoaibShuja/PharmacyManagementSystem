begin;
create or replace function public.update_staff_profile(requested_user_id uuid, requested_name text, requested_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active) then
    raise exception 'Only an active Admin can edit staff accounts.';
  end if;
  if requested_user_id = auth.uid() and not requested_active then raise exception 'You cannot deactivate your own account.'; end if;
  if requested_name is null or length(trim(requested_name)) not between 1 and 120 or requested_active is null then raise exception 'Enter a valid name and status.'; end if;
  update public.profiles set full_name = trim(requested_name), is_active = requested_active where id = requested_user_id;
  if not found then raise exception 'User profile not found.'; end if;
end; $$;
revoke all on function public.update_staff_profile(uuid, text, boolean) from public, anon;
grant execute on function public.update_staff_profile(uuid, text, boolean) to authenticated;
create or replace function private.sync_profile_email() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id and new.email is distinct from old.email;
  return new;
end; $$;
create trigger sync_profile_email after update of email on auth.users for each row execute function private.sync_profile_email();
create or replace function public.change_user_role(requested_user_id uuid, requested_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active) then raise exception 'Only an active Admin can change user roles.'; end if;
  if requested_user_id = auth.uid() then raise exception 'You cannot change your own role.'; end if;
  if requested_role is null then raise exception 'Choose a valid role.'; end if;
  update public.profiles set role = requested_role where id = requested_user_id;
  if not found then raise exception 'User profile not found.'; end if;
end; $$;
commit;
