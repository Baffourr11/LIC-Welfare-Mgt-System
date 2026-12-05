alter table public.profiles
  alter column status set default 'active';

update public.profiles
set status = 'active',
    updated_at = now()
where status = 'pending';

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role_id uuid;
begin
  insert into public.profiles (id, full_name, phone, status)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(new.email, '@', 1)
    ),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    'active'
  );

  insert into public.members (profile_id, membership_number)
  values (new.id, 'LIC-' || lpad(nextval('public.membership_number_seq')::text, 5, '0'));

  select id into assigned_role_id from public.roles where key = 'church_member';
  if assigned_role_id is not null then
    insert into public.user_roles (user_id, role_id) values (new.id, assigned_role_id);
  end if;

  return new;
end;
$$;
