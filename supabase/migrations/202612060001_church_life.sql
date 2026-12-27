insert into public.permissions (key, description) values
  ('events.manage', 'Create church events and record attendance'),
  ('giving.manage', 'Manage funds, pledges, and giving records'),
  ('volunteers.manage', 'Manage ministries and volunteer assignments'),
  ('care.manage', 'Manage confidential pastoral care requests'),
  ('facilities.manage', 'Manage church rooms and booking approvals'),
  ('members.bulk', 'Perform bulk member administration')
on conflict (key) do nothing;

insert into public.role_permissions (role_id, permission_id)
select role_row.id, permission_row.id
from public.roles role_row
cross join public.permissions permission_row
where role_row.key = 'super_admin'
  and permission_row.key in ('events.manage', 'giving.manage', 'volunteers.manage', 'care.manage', 'facilities.manage', 'members.bulk')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select role_row.id, permission_row.id
from public.roles role_row
cross join public.permissions permission_row
where (role_row.key = 'welfare_manager' and permission_row.key in ('events.manage', 'giving.manage', 'volunteers.manage', 'care.manage', 'facilities.manage', 'members.bulk'))
   or (role_row.key = 'treasurer' and permission_row.key = 'giving.manage')
   or (role_row.key = 'secretary' and permission_row.key in ('events.manage', 'volunteers.manage', 'members.bulk'))
on conflict do nothing;

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.members add column if not exists household_id uuid references public.households(id) on delete set null;

create table if not exists public.member_preferences (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  directory_visible boolean not null default false,
  household_visible boolean not null default false,
  in_app_notifications boolean not null default true,
  email_notifications boolean not null default false,
  sms_notifications boolean not null default false,
  whatsapp_notifications boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.church_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 160),
  description text not null default '',
  event_type text not null default 'service' check (event_type in ('service', 'meeting', 'community', 'other')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text not null default '',
  capacity integer check (capacity is null or capacity > 0),
  registration_required boolean not null default false,
  status text not null default 'published' check (status in ('draft', 'published', 'cancelled')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.church_events(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  status text not null default 'registered' check (status in ('registered', 'cancelled', 'attended')),
  registered_at timestamptz not null default now(),
  unique (event_id, member_id)
);

create table if not exists public.event_attendance (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.church_events(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  recorded_by uuid not null references public.profiles(id),
  checked_in_at timestamptz not null default now(),
  unique (event_id, member_id)
);

create table if not exists public.giving_funds (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 100),
  description text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.giving_pledges (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  fund_id uuid not null references public.giving_funds(id),
  amount bigint not null check (amount > 0),
  frequency text not null default 'once' check (frequency in ('once', 'weekly', 'monthly', 'annually')),
  due_on date,
  status text not null default 'open' check (status in ('open', 'fulfilled', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.giving_records (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete restrict,
  fund_id uuid not null references public.giving_funds(id),
  amount bigint not null check (amount > 0),
  method public.payment_method not null,
  reference text,
  received_at timestamptz not null default now(),
  recorded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.volunteer_ministries (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 100),
  description text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.volunteer_availability (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  ministry_id uuid not null references public.volunteer_ministries(id),
  available_from date not null,
  available_to date,
  notes text not null default '',
  status text not null default 'available' check (status in ('available', 'withdrawn')),
  created_at timestamptz not null default now(),
  check (available_to is null or available_to >= available_from)
);

create table if not exists public.volunteer_assignments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  ministry_id uuid not null references public.volunteer_ministries(id),
  event_id uuid references public.church_events(id) on delete set null,
  role text not null check (length(trim(role)) between 1 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz,
  status text not null default 'assigned' check (status in ('assigned', 'confirmed', 'completed', 'cancelled')),
  assigned_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);

create table if not exists public.care_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  category text not null default 'prayer' check (category in ('prayer', 'pastoral_visit', 'counselling', 'practical_support', 'other')),
  summary text not null check (length(trim(summary)) between 1 and 2000),
  preferred_contact text not null default 'phone' check (preferred_contact in ('phone', 'email', 'in_person')),
  status text not null default 'new' check (status in ('new', 'in_progress', 'follow_up', 'closed')),
  assigned_to uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.care_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.care_requests(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  note text not null check (length(trim(note)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.church_rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 100),
  location text not null default '',
  capacity integer check (capacity is null or capacity > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.room_bookings (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.church_rooms(id),
  requested_by uuid not null references public.profiles(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  purpose text not null check (length(trim(purpose)) between 1 and 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'cancelled')),
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.form_drafts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  form_key text not null check (length(form_key) between 1 and 80),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (owner_id, form_key)
);

create index if not exists church_events_calendar_idx on public.church_events (starts_at) where status = 'published';
create index if not exists event_registrations_member_idx on public.event_registrations (member_id, registered_at desc);
create index if not exists giving_records_member_idx on public.giving_records (member_id, received_at desc);
create index if not exists volunteer_assignments_member_idx on public.volunteer_assignments (member_id, starts_at desc);
create index if not exists care_requests_member_idx on public.care_requests (member_id, created_at desc);
create index if not exists room_bookings_owner_idx on public.room_bookings (requested_by, starts_at desc);

alter table public.households enable row level security;
alter table public.member_preferences enable row level security;
alter table public.church_events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.event_attendance enable row level security;
alter table public.giving_funds enable row level security;
alter table public.giving_pledges enable row level security;
alter table public.giving_records enable row level security;
alter table public.volunteer_ministries enable row level security;
alter table public.volunteer_availability enable row level security;
alter table public.volunteer_assignments enable row level security;
alter table public.care_requests enable row level security;
alter table public.care_notes enable row level security;
alter table public.church_rooms enable row level security;
alter table public.room_bookings enable row level security;
alter table public.form_drafts enable row level security;

grant select, insert, update, delete on public.households, public.member_preferences, public.event_registrations, public.giving_pledges, public.volunteer_availability, public.care_requests, public.room_bookings, public.form_drafts to authenticated;
grant select, insert, update, delete on public.church_events, public.event_attendance, public.giving_funds, public.giving_records, public.volunteer_ministries, public.volunteer_assignments, public.care_notes, public.church_rooms to authenticated;
grant select on public.households, public.member_preferences, public.church_events, public.event_registrations, public.event_attendance, public.giving_funds, public.giving_pledges, public.giving_records, public.volunteer_ministries, public.volunteer_availability, public.volunteer_assignments, public.care_requests, public.church_rooms, public.room_bookings, public.form_drafts to authenticated;

create policy "Households visible to members or member managers" on public.households for select to authenticated
  using (public.has_permission(auth.uid(), 'members.manage') or exists (select 1 from public.members member_row where member_row.household_id = households.id and member_row.profile_id = auth.uid()));
create policy "Households managed by member managers" on public.households for all to authenticated
  using (public.has_permission(auth.uid(), 'members.manage')) with check (public.has_permission(auth.uid(), 'members.manage'));

create policy "Members manage own preferences" on public.member_preferences for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "Member managers read preferences" on public.member_preferences for select to authenticated
  using (public.has_permission(auth.uid(), 'members.manage'));

create policy "Active members read published events" on public.church_events for select to authenticated
  using (status = 'published' and exists (select 1 from public.profiles where id = auth.uid() and status = 'active') or public.has_permission(auth.uid(), 'events.manage'));
create policy "Event managers manage events" on public.church_events for all to authenticated
  using (public.has_permission(auth.uid(), 'events.manage')) with check (public.has_permission(auth.uid(), 'events.manage'));

create policy "Members read own event registrations" on public.event_registrations for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'events.manage'));
create policy "Members register themselves" on public.event_registrations for insert to authenticated
  with check (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()));
create policy "Members cancel own registrations or event managers manage" on public.event_registrations for update to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'events.manage'))
  with check ((exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) and status = 'cancelled') or public.has_permission(auth.uid(), 'events.manage'));
create policy "Event managers delete registrations" on public.event_registrations for delete to authenticated
  using (public.has_permission(auth.uid(), 'events.manage'));

create policy "Members read own attendance" on public.event_attendance for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'events.manage'));
create policy "Event managers record attendance" on public.event_attendance for all to authenticated
  using (public.has_permission(auth.uid(), 'events.manage')) with check (public.has_permission(auth.uid(), 'events.manage'));

create policy "Active members read giving funds" on public.giving_funds for select to authenticated
  using (active or public.has_permission(auth.uid(), 'giving.manage'));
create policy "Giving managers manage funds" on public.giving_funds for all to authenticated
  using (public.has_permission(auth.uid(), 'giving.manage')) with check (public.has_permission(auth.uid(), 'giving.manage'));
create policy "Members read own pledges" on public.giving_pledges for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'giving.manage'));
create policy "Members create own pledges" on public.giving_pledges for insert to authenticated
  with check (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()));
create policy "Giving managers manage pledges" on public.giving_pledges for all to authenticated
  using (public.has_permission(auth.uid(), 'giving.manage')) with check (public.has_permission(auth.uid(), 'giving.manage'));
create policy "Members read own giving records" on public.giving_records for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'giving.manage'));
create policy "Giving managers record gifts" on public.giving_records for all to authenticated
  using (public.has_permission(auth.uid(), 'giving.manage')) with check (public.has_permission(auth.uid(), 'giving.manage'));

create policy "Active members read ministries" on public.volunteer_ministries for select to authenticated
  using (active or public.has_permission(auth.uid(), 'volunteers.manage'));
create policy "Volunteer managers manage ministries" on public.volunteer_ministries for all to authenticated
  using (public.has_permission(auth.uid(), 'volunteers.manage')) with check (public.has_permission(auth.uid(), 'volunteers.manage'));
create policy "Members read own availability" on public.volunteer_availability for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'volunteers.manage'));
create policy "Members manage own availability" on public.volunteer_availability for insert to authenticated
  with check (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()));
create policy "Members update own availability or managers update" on public.volunteer_availability for update to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'volunteers.manage'))
  with check (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'volunteers.manage'));
create policy "Volunteer managers delete availability" on public.volunteer_availability for delete to authenticated
  using (public.has_permission(auth.uid(), 'volunteers.manage'));
create policy "Members read own assignments" on public.volunteer_assignments for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'volunteers.manage'));
create policy "Volunteer managers manage assignments" on public.volunteer_assignments for all to authenticated
  using (public.has_permission(auth.uid(), 'volunteers.manage')) with check (public.has_permission(auth.uid(), 'volunteers.manage'));

create policy "Members read own care requests" on public.care_requests for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'care.manage'));
create policy "Members submit own care requests" on public.care_requests for insert to authenticated
  with check (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()));
create policy "Care team manages requests" on public.care_requests for update to authenticated
  using (public.has_permission(auth.uid(), 'care.manage')) with check (public.has_permission(auth.uid(), 'care.manage'));
create policy "Care team reads confidential notes" on public.care_notes for select to authenticated
  using (public.has_permission(auth.uid(), 'care.manage'));
create policy "Care team writes confidential notes" on public.care_notes for all to authenticated
  using (public.has_permission(auth.uid(), 'care.manage')) with check (public.has_permission(auth.uid(), 'care.manage'));

create policy "Active members read available rooms" on public.church_rooms for select to authenticated
  using (active or public.has_permission(auth.uid(), 'facilities.manage'));
create policy "Facility managers manage rooms" on public.church_rooms for all to authenticated
  using (public.has_permission(auth.uid(), 'facilities.manage')) with check (public.has_permission(auth.uid(), 'facilities.manage'));
create policy "Members read own room bookings" on public.room_bookings for select to authenticated
  using (requested_by = auth.uid() or public.has_permission(auth.uid(), 'facilities.manage'));
create policy "Active members request room bookings" on public.room_bookings for insert to authenticated
  with check (requested_by = auth.uid() and exists (select 1 from public.profiles where id = auth.uid() and status = 'active'));
create policy "Members cancel own pending bookings or managers review" on public.room_bookings for update to authenticated
  using ((requested_by = auth.uid() and status = 'pending') or public.has_permission(auth.uid(), 'facilities.manage'))
  with check ((requested_by = auth.uid() and status = 'cancelled') or public.has_permission(auth.uid(), 'facilities.manage'));

create policy "Users manage own form drafts" on public.form_drafts for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create or replace function public.member_directory()
returns table (member_id uuid, full_name text, membership_number text, household_name text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select member.id, profile.full_name, member.membership_number,
         case when preferences.household_visible then household.name else null end
  from public.members member
  join public.profiles profile on profile.id = member.profile_id and profile.status = 'active'
  join public.member_preferences preferences on preferences.profile_id = profile.id and preferences.directory_visible
  left join public.households household on household.id = member.household_id
  where auth.uid() is not null
    and exists (select 1 from public.profiles actor where actor.id = auth.uid() and actor.status = 'active')
  order by profile.full_name;
$$;

revoke all on function public.member_directory() from public, anon;
grant execute on function public.member_directory() to authenticated;

create or replace function public.church_staff_member_directory()
returns table (member_id uuid, full_name text, membership_number text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select member.id, profile.full_name, member.membership_number
  from public.members member
  join public.profiles profile on profile.id = member.profile_id and profile.status = 'active'
  where auth.uid() is not null
    and (
      public.has_permission(auth.uid(), 'members.manage')
      or public.has_permission(auth.uid(), 'events.manage')
      or public.has_permission(auth.uid(), 'giving.manage')
      or public.has_permission(auth.uid(), 'volunteers.manage')
      or public.has_permission(auth.uid(), 'care.manage')
      or public.has_permission(auth.uid(), 'facilities.manage')
    )
  order by profile.full_name;
$$;

revoke all on function public.church_staff_member_directory() from public, anon;
grant execute on function public.church_staff_member_directory() to authenticated;

create or replace function public.register_for_church_event(target_event_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  actor_member_id uuid;
  event_row public.church_events%rowtype;
  registration_id uuid;
begin
  select id into actor_member_id from public.members where profile_id = actor_id;
  if actor_id is null or actor_member_id is null or not exists (select 1 from public.profiles where id = actor_id and status = 'active') then
    raise exception 'An active member account is required';
  end if;

  select * into event_row from public.church_events where id = target_event_id and status = 'published' for update;
  if not found then raise exception 'This event is not open for registration'; end if;
  if event_row.capacity is not null and (
    select count(*) from public.event_registrations where event_id = target_event_id and status = 'registered'
  ) >= event_row.capacity then
    raise exception 'This event has reached capacity';
  end if;

  insert into public.event_registrations (event_id, member_id)
  values (target_event_id, actor_member_id)
  on conflict (event_id, member_id) do update
    set status = 'registered', registered_at = now()
    where public.event_registrations.status = 'cancelled'
  returning id into registration_id;
  if registration_id is null then raise exception 'You are already registered for this event'; end if;
  return registration_id;
end;
$$;

revoke all on function public.register_for_church_event(uuid) from public, anon;
grant execute on function public.register_for_church_event(uuid) to authenticated;
revoke insert on public.event_registrations from authenticated;

create or replace function public.request_church_room_booking(
  target_room_id uuid,
  requested_start timestamptz,
  requested_end timestamptz,
  booking_purpose text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  booking_id uuid;
begin
  if actor_id is null or not exists (select 1 from public.profiles where id = actor_id and status = 'active') then
    raise exception 'An active account is required';
  end if;
  if requested_start <= now() or requested_end <= requested_start or length(trim(booking_purpose)) not between 1 and 500 then
    raise exception 'Enter a future time range and a valid purpose';
  end if;
  perform pg_advisory_xact_lock(hashtext(target_room_id::text), hashtext('church_room_booking'));
  if not exists (select 1 from public.church_rooms where id = target_room_id and active) then
    raise exception 'This room is unavailable';
  end if;
  if exists (
    select 1 from public.room_bookings
    where room_id = target_room_id and status in ('pending', 'approved')
      and starts_at < requested_end and ends_at > requested_start
  ) then raise exception 'This room is already requested during that time'; end if;

  insert into public.room_bookings (room_id, requested_by, starts_at, ends_at, purpose)
  values (target_room_id, actor_id, requested_start, requested_end, trim(booking_purpose))
  returning id into booking_id;
  return booking_id;
end;
$$;

revoke all on function public.request_church_room_booking(uuid, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.request_church_room_booking(uuid, timestamptz, timestamptz, text) to authenticated;

create or replace function public.review_church_room_booking(target_booking_id uuid, decision text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  booking_row public.room_bookings%rowtype;
begin
  if actor_id is null or not public.has_permission(actor_id, 'facilities.manage') then
    raise exception 'You do not have permission to review room bookings';
  end if;
  if decision not in ('approved', 'declined') then raise exception 'Choose approve or decline'; end if;
  select * into booking_row from public.room_bookings where id = target_booking_id for update;
  if not found or booking_row.status <> 'pending' then raise exception 'This booking is no longer pending'; end if;
  perform pg_advisory_xact_lock(hashtext(booking_row.room_id::text), hashtext('church_room_booking'));
  if decision = 'approved' and exists (
    select 1 from public.room_bookings other_booking
    where other_booking.room_id = booking_row.room_id and other_booking.id <> target_booking_id
      and other_booking.status = 'approved'
      and other_booking.starts_at < booking_row.ends_at and other_booking.ends_at > booking_row.starts_at
  ) then raise exception 'Another booking has already been approved for this time'; end if;
  update public.room_bookings set status = decision, reviewed_by = actor_id where id = target_booking_id;
end;
$$;

revoke all on function public.review_church_room_booking(uuid, text) from public, anon;
grant execute on function public.review_church_room_booking(uuid, text) to authenticated;

create or replace function public.bulk_approve_members(target_member_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  approved_profile_ids uuid[];
  approved_count integer := 0;
begin
  if actor_id is null or not public.has_permission(actor_id, 'members.bulk') then
    raise exception 'You do not have permission to bulk approve members';
  end if;
  if coalesce(array_length(target_member_ids, 1), 0) not between 1 and 100 then
    raise exception 'Select between 1 and 100 members';
  end if;

  with approved_profiles as (
    update public.profiles profile
    set status = 'active', updated_at = now()
    from public.members member
    where member.id = any(target_member_ids) and member.profile_id = profile.id and profile.status = 'pending'
    returning profile.id
  )
  select array_agg(id) into approved_profile_ids from approved_profiles;

  if coalesce(array_length(approved_profile_ids, 1), 0) > 0 then
    update public.members set approved_by = actor_id, approved_at = now() where profile_id = any(approved_profile_ids);
    get diagnostics approved_count = row_count;
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
    select actor_id, 'member.approved', 'member', member.id, jsonb_build_object('source', 'bulk')
    from public.members member where member.profile_id = any(approved_profile_ids);
  end if;
  return approved_count;
end;
$$;

revoke all on function public.bulk_approve_members(uuid[]) from public, anon;
grant execute on function public.bulk_approve_members(uuid[]) to authenticated;

create or replace function public.audit_church_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  changed_id uuid;
begin
  changed_id := case when tg_op = 'DELETE' then old.id else new.id end;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), lower(tg_op), tg_table_name, changed_id, jsonb_build_object('area', 'church_life'));
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'households', 'church_events', 'event_registrations', 'event_attendance',
    'giving_funds', 'giving_pledges', 'giving_records', 'volunteer_ministries',
    'volunteer_availability', 'volunteer_assignments', 'care_requests', 'care_notes',
    'church_rooms', 'room_bookings'
  ] loop
    execute format('drop trigger if exists audit_church_change on public.%I', table_name);
    execute format('create trigger audit_church_change after insert or update or delete on public.%I for each row execute function public.audit_church_change()', table_name);
  end loop;
end;
$$;

revoke all on function public.audit_church_change() from public, anon, authenticated;

grant select on public.households, public.member_preferences, public.church_events, public.event_registrations, public.event_attendance, public.giving_funds, public.giving_pledges, public.giving_records, public.volunteer_ministries, public.volunteer_availability, public.volunteer_assignments, public.care_requests, public.care_notes, public.church_rooms, public.room_bookings, public.form_drafts to authenticated;