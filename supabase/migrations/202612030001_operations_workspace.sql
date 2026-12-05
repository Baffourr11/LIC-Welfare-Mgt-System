alter table public.welfare_requests
  add column if not exists category text not null default 'general',
  add column if not exists requested_amount bigint not null default 0 check (requested_amount >= 0),
  add column if not exists approved_amount bigint check (approved_amount is null or approved_amount >= 0),
  add column if not exists review_notes text,
  add column if not exists reviewed_by uuid references public.profiles(id),
  add column if not exists reviewed_at timestamptz,
  add column if not exists disbursed_at timestamptz;

alter table public.welfare_expenses
  add column if not exists payee text not null default 'Church',
  add column if not exists category text not null default 'administrative',
  add column if not exists method public.payment_method not null default 'cash',
  add column if not exists reference text,
  add column if not exists welfare_request_id uuid references public.welfare_requests(id) on delete set null,
  add column if not exists status text not null default 'paid';

create table if not exists public.organization_settings (
  setting_key text primary key,
  setting_value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

alter table public.organization_settings enable row level security;

grant insert, update on public.welfare_requests to authenticated;
grant insert on public.welfare_expenses to authenticated;
grant insert on public.notifications, public.notification_logs to authenticated;
grant select, insert, update on public.organization_settings to authenticated;
grant insert, update, delete on public.buses, public.drivers, public.bus_schedules to authenticated;

drop policy if exists "Members can submit own assistance requests" on public.welfare_requests;
create policy "Members can submit own assistance requests"
  on public.welfare_requests for insert to authenticated
  with check (
    exists (
      select 1 from public.members member
      join public.profiles profile on profile.id = member.profile_id
      where member.id = member_id and member.profile_id = auth.uid() and profile.status = 'active'
    )
  );

drop policy if exists "Assistance managers can create requests" on public.welfare_requests;
create policy "Assistance managers can create requests"
  on public.welfare_requests for insert to authenticated
  with check (public.has_permission(auth.uid(), 'assistance.manage'));

drop policy if exists "Assistance managers can manage requests" on public.welfare_requests;
create policy "Assistance managers can manage requests"
  on public.welfare_requests for update to authenticated
  using (public.has_permission(auth.uid(), 'assistance.manage'))
  with check (public.has_permission(auth.uid(), 'assistance.manage'));

drop policy if exists "Payment staff can read member records" on public.members;
create policy "Payment staff can read member records"
  on public.members for select to authenticated
  using (public.has_permission(auth.uid(), 'payments.manage'));

drop policy if exists "Payment staff can read member profiles" on public.profiles;
create policy "Payment staff can read member profiles"
  on public.profiles for select to authenticated
  using (public.has_permission(auth.uid(), 'payments.manage'));

drop policy if exists "Contribution managers can read obligation allocations" on public.payment_allocations;
create policy "Contribution managers can read obligation allocations"
  on public.payment_allocations for select to authenticated
  using (target_type = 'obligation' and public.has_permission(auth.uid(), 'contributions.manage'));

drop policy if exists "Report viewers can read member profiles" on public.profiles;
create policy "Report viewers can read member profiles"
  on public.profiles for select to authenticated
  using (public.has_permission(auth.uid(), 'reports.view'));

drop policy if exists "Report viewers can read member records" on public.members;
create policy "Report viewers can read member records"
  on public.members for select to authenticated
  using (public.has_permission(auth.uid(), 'reports.view'));

drop policy if exists "Report viewers can read payments" on public.payments;
create policy "Report viewers can read payments"
  on public.payments for select to authenticated
  using (public.has_permission(auth.uid(), 'reports.view'));

drop policy if exists "Report viewers can read payment allocations" on public.payment_allocations;
create policy "Report viewers can read payment allocations"
  on public.payment_allocations for select to authenticated
  using (public.has_permission(auth.uid(), 'reports.view'));

drop policy if exists "Report viewers can read welfare expenses" on public.welfare_expenses;
create policy "Report viewers can read welfare expenses"
  on public.welfare_expenses for select to authenticated
  using (public.has_permission(auth.uid(), 'reports.view'));

drop policy if exists "Report viewers can read welfare requests" on public.welfare_requests;
create policy "Report viewers can read welfare requests"
  on public.welfare_requests for select to authenticated
  using (public.has_permission(auth.uid(), 'reports.view'));

create or replace function public.disburse_welfare_request(
  target_request_id uuid,
  disbursement_method public.payment_method,
  voucher_reference text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  request_row public.welfare_requests%rowtype;
  payee_name text;
begin
  if actor_id is null or not public.has_permission(actor_id, 'assistance.manage') then
    raise exception 'Permission denied';
  end if;

  select * into request_row
  from public.welfare_requests
  where id = target_request_id
  for update;

  if request_row.id is null or request_row.status <> 'approved' then
    raise exception 'Only approved assistance cases can be disbursed';
  end if;
  if request_row.approved_amount is null or request_row.approved_amount <= 0 then
    raise exception 'An approved amount is required before disbursement';
  end if;

  select profile.full_name into payee_name
  from public.members member
  join public.profiles profile on profile.id = member.profile_id
  where member.id = request_row.member_id;

  insert into public.welfare_expenses (
    amount, description, recorded_by, payee, category, method, reference, welfare_request_id, status
  ) values (
    request_row.approved_amount,
    'Welfare assistance: ' || request_row.category,
    actor_id,
    coalesce(payee_name, 'Member welfare support'),
    'welfare',
    disbursement_method,
    nullif(btrim(voucher_reference), ''),
    request_row.id,
    'paid'
  );

  update public.welfare_requests
  set status = 'disbursed', disbursed_at = now()
  where id = request_row.id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (actor_id, 'assistance.disbursed', 'welfare_request', request_row.id, jsonb_build_object('amount', request_row.approved_amount));
end;
$$;

revoke all on function public.disburse_welfare_request(uuid, public.payment_method, text) from public, anon;
grant execute on function public.disburse_welfare_request(uuid, public.payment_method, text) to authenticated;

drop policy if exists "Expense managers can insert expenses" on public.welfare_expenses;
create policy "Expense managers can insert expenses"
  on public.welfare_expenses for insert to authenticated
  with check (public.has_permission(auth.uid(), 'expenses.manage'));

drop policy if exists "Expense managers can update expenses" on public.welfare_expenses;
create policy "Expense managers can update expenses"
  on public.welfare_expenses for update to authenticated
  using (public.has_permission(auth.uid(), 'expenses.manage'))
  with check (public.has_permission(auth.uid(), 'expenses.manage'));

drop policy if exists "Notification managers can send announcements" on public.notifications;
create policy "Notification managers can send announcements"
  on public.notifications for insert to authenticated
  with check (public.has_permission(auth.uid(), 'notifications.send') and created_by = auth.uid());

drop policy if exists "Notification managers can create delivery logs" on public.notification_logs;
create policy "Notification managers can create delivery logs"
  on public.notification_logs for insert to authenticated
  with check (public.has_permission(auth.uid(), 'notifications.send'));

drop policy if exists "Settings readable by authenticated staff" on public.organization_settings;
create policy "Settings readable by authenticated staff"
  on public.organization_settings for select to authenticated
  using (public.has_permission(auth.uid(), 'access.manage'));

drop policy if exists "Settings manageable by access managers" on public.organization_settings;
create policy "Settings manageable by access managers"
  on public.organization_settings for all to authenticated
  using (public.has_permission(auth.uid(), 'access.manage'))
  with check (public.has_permission(auth.uid(), 'access.manage'));

drop policy if exists "Transport managers manage buses" on public.buses;
create policy "Transport managers manage buses"
  on public.buses for all to authenticated
  using (public.has_permission(auth.uid(), 'transport.manage'))
  with check (public.has_permission(auth.uid(), 'transport.manage'));

drop policy if exists "Transport managers manage drivers" on public.drivers;
create policy "Transport managers manage drivers"
  on public.drivers for all to authenticated
  using (public.has_permission(auth.uid(), 'transport.manage'))
  with check (public.has_permission(auth.uid(), 'transport.manage'));

drop policy if exists "Transport managers manage schedules" on public.bus_schedules;
create policy "Transport managers manage schedules"
  on public.bus_schedules for all to authenticated
  using (public.has_permission(auth.uid(), 'transport.manage'))
  with check (public.has_permission(auth.uid(), 'transport.manage'));

drop policy if exists "Transport managers review bookings" on public.bus_bookings;
create policy "Transport managers review bookings"
  on public.bus_bookings for update to authenticated
  using (public.has_permission(auth.uid(), 'transport.manage'))
  with check (public.has_permission(auth.uid(), 'transport.manage'));

drop policy if exists "Members read own notification logs" on public.notification_logs;
create policy "Members read own notification logs"
  on public.notification_logs for select to authenticated
  using (
    exists (
      select 1 from public.members member
      where member.id = member_id and member.profile_id = auth.uid()
    )
    or public.has_permission(auth.uid(), 'notifications.send')
  );

create or replace function public.update_my_profile(new_full_name text, new_phone text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
begin
  if actor_id is null or length(trim(new_full_name)) = 0 or length(trim(new_full_name)) > 160 then
    raise exception 'Enter a valid full name';
  end if;

  update public.profiles
  set full_name = trim(new_full_name),
      phone = nullif(trim(new_phone), ''),
      updated_at = now()
  where id = actor_id;

  if not found then raise exception 'Member profile was not found'; end if;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id)
  values (actor_id, 'profile.updated', 'profile', actor_id);
end;
$$;

create or replace function public.get_member_bus_schedules()
returns table (
  schedule_id uuid,
  destination text,
  departure_at timestamptz,
  bus_id uuid,
  bus_name text,
  capacity integer,
  seats_booked bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select schedule.id, schedule.destination, schedule.departure_at,
         bus.id, bus.name, bus.capacity,
         coalesce(sum(booking.seats) filter (where booking.status in ('pending', 'approved')), 0)::bigint
  from public.bus_schedules schedule
  join public.buses bus on bus.id = schedule.bus_id and bus.active
  left join public.bus_bookings booking on booking.schedule_id = schedule.id
  where schedule.departure_at > now()
    and exists (select 1 from public.profiles profile where profile.id = auth.uid() and profile.status = 'active')
  group by schedule.id, bus.id
  order by schedule.departure_at;
$$;

create or replace function public.cancel_own_bus_booking(target_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  actor_member_id uuid;
  booking_status public.booking_status;
begin
  select id into actor_member_id from public.members where profile_id = actor_id;
  select status into booking_status
  from public.bus_bookings
  where id = target_booking_id and member_id = actor_member_id
  for update;

  if booking_status is distinct from 'pending' then
    raise exception 'Only pending bookings can be cancelled';
  end if;

  update public.bus_bookings set status = 'cancelled' where id = target_booking_id;
end;
$$;

revoke all on function public.update_my_profile(text, text) from public, anon;
revoke all on function public.get_member_bus_schedules() from public, anon;
revoke all on function public.cancel_own_bus_booking(uuid) from public, anon;
grant execute on function public.update_my_profile(text, text) to authenticated;
grant execute on function public.get_member_bus_schedules() to authenticated;
grant execute on function public.cancel_own_bus_booking(uuid) to authenticated;
