create extension if not exists pgcrypto;

create type public.profile_status as enum ('pending', 'active', 'suspended');
create type public.cycle_status as enum ('open', 'closed');
create type public.payment_method as enum ('cash', 'mobile_money', 'bank', 'gateway');
create type public.payment_status as enum ('recorded', 'void');
create type public.overdraft_status as enum ('open', 'closed');
create type public.overdraft_transaction_type as enum ('draw', 'repayment');
create type public.booking_status as enum ('pending', 'approved', 'rejected', 'cancelled');

create sequence public.membership_number_seq start 1001;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  status public.profile_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  membership_number text not null unique,
  joined_on date not null default current_date,
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  description text not null
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  assigned_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create table public.user_permissions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  granted boolean not null,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  primary key (user_id, permission_id)
);

insert into public.roles (key, name) values
  ('super_admin', 'Super Admin'),
  ('welfare_manager', 'Welfare Manager'),
  ('treasurer', 'Treasurer'),
  ('secretary', 'Secretary'),
  ('transport_manager', 'Transport Manager'),
  ('church_member', 'Church Member');

insert into public.permissions (key, description) values
  ('access.manage', 'Manage user roles and individual permissions'),
  ('members.manage', 'Create, view, approve, and update members'),
  ('contributions.manage', 'Manage contribution cycles and obligations'),
  ('payments.manage', 'Record and manage payments'),
  ('credits.manage', 'Manage member credit and advances'),
  ('overdrafts.authorize', 'Authorize and manage overdraft facilities'),
  ('assistance.manage', 'Manage welfare assistance requests'),
  ('expenses.manage', 'Manage welfare expenditure'),
  ('reports.view', 'View welfare reports'),
  ('notifications.send', 'Manage member notifications'),
  ('transport.manage', 'Manage transport schedules and bookings');

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r cross join public.permissions p
where r.key = 'super_admin';

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r cross join public.permissions p
where r.key = 'welfare_manager'
  and p.key in ('members.manage', 'contributions.manage', 'payments.manage', 'credits.manage', 'overdrafts.authorize', 'assistance.manage', 'expenses.manage', 'reports.view', 'notifications.send');

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r cross join public.permissions p
where (r.key = 'treasurer' and p.key in ('payments.manage', 'credits.manage', 'reports.view'))
   or (r.key = 'secretary' and p.key in ('members.manage', 'reports.view'))
   or (r.key = 'transport_manager' and p.key = 'transport.manage');

create or replace function public.has_permission(uid uuid, permission_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles profile
    where profile.id = uid
      and profile.status = 'active'
      and coalesce(
        (
          select override.granted
          from public.user_permissions override
          join public.permissions permission on permission.id = override.permission_id
          where override.user_id = uid and permission.key = permission_key
        ),
        exists (
          select 1
          from public.user_roles user_role
          join public.role_permissions role_permission on role_permission.role_id = user_role.role_id
          join public.permissions permission on permission.id = role_permission.permission_id
          where user_role.user_id = uid and permission.key = permission_key
        )
      )
  );
$$;

revoke all on function public.has_permission(uuid, text) from public, anon;
grant execute on function public.has_permission(uuid, text) to authenticated;

create table public.contribution_cycles (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  due_date date not null,
  amount bigint not null check (amount > 0),
  status public.cycle_status not null default 'open',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.member_obligations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  cycle_id uuid not null references public.contribution_cycles(id),
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (member_id, cycle_id)
);

create index member_obligations_member_due_idx on public.member_obligations (member_id, created_at, id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id),
  amount bigint not null check (amount > 0),
  method public.payment_method not null,
  reference text,
  recorded_by uuid not null references public.profiles(id),
  status public.payment_status not null default 'recorded',
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.member_advances (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references public.members(id) on delete cascade,
  cached_balance bigint not null default 0 check (cached_balance >= 0),
  updated_at timestamptz not null default now()
);

create table public.advance_transactions (
  id uuid primary key default gen_random_uuid(),
  advance_id uuid not null references public.member_advances(id) on delete cascade,
  payment_id uuid references public.payments(id),
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index advance_transactions_fifo_idx on public.advance_transactions (advance_id, created_at, id);

create table public.member_wallets (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references public.members(id) on delete cascade,
  cached_balance bigint not null default 0 check (cached_balance >= 0),
  updated_at timestamptz not null default now()
);

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.member_wallets(id) on delete cascade,
  payment_id uuid references public.payments(id),
  transaction_type text not null check (transaction_type in ('credit', 'debit')),
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now()
);

create table public.overdraft_facilities (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  authorized_limit bigint not null check (authorized_limit > 0),
  cached_balance bigint not null default 0 check (cached_balance >= 0),
  approved_by uuid not null references public.profiles(id),
  reason text not null,
  status public.overdraft_status not null default 'open',
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table public.overdraft_transactions (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.overdraft_facilities(id) on delete cascade,
  transaction_type public.overdraft_transaction_type not null,
  amount bigint not null check (amount > 0),
  payment_id uuid references public.payments(id),
  recorded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references public.payments(id) on delete cascade,
  source_advance_transaction_id uuid references public.advance_transactions(id),
  source_wallet_transaction_id uuid references public.wallet_transactions(id),
  target_type text not null check (target_type in ('obligation', 'advance', 'credit', 'overdraft')),
  target_id uuid not null,
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now(),
  check (payment_id is not null or source_advance_transaction_id is not null or source_wallet_transaction_id is not null)
);

create index payment_allocations_target_idx on public.payment_allocations (target_type, target_id);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.welfare_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id),
  details text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.welfare_expenses (
  id uuid primary key default gen_random_uuid(),
  amount bigint not null check (amount > 0),
  description text not null,
  recorded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  status text not null default 'queued',
  created_at timestamptz not null default now()
);

create table public.buses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  capacity integer not null check (capacity > 0),
  active boolean not null default true
);

create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  active boolean not null default true
);

create table public.bus_schedules (
  id uuid primary key default gen_random_uuid(),
  bus_id uuid not null references public.buses(id),
  driver_id uuid references public.drivers(id),
  departure_at timestamptz not null,
  destination text not null
);

create table public.bus_bookings (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references public.bus_schedules(id),
  member_id uuid not null references public.members(id),
  seats integer not null default 1 check (seats > 0),
  status public.booking_status not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role_id uuid;
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'phone', '')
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

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create or replace function public.create_contribution_cycle(
  cycle_label text,
  cycle_due_date date,
  flat_amount bigint
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  cycle_id uuid;
  active_member record;
  obligation_id uuid;
  member_advance_id uuid;
  advance_credit record;
  amount_due bigint;
  amount_available bigint;
  amount_to_allocate bigint;
  amount_applied bigint;
begin
  if not public.has_permission(actor_id, 'contributions.manage') then
    raise exception 'Permission denied';
  end if;
  if flat_amount <= 0 then raise exception 'Contribution amount must be positive'; end if;

  insert into public.contribution_cycles (label, due_date, amount, created_by)
  values (cycle_label, cycle_due_date, flat_amount, actor_id)
  returning id into cycle_id;

  for active_member in
    select member.id as member_id
    from public.members member
    join public.profiles profile on profile.id = member.profile_id
    where profile.status = 'active'
    order by member.id
  loop
    perform 1 from public.members where id = active_member.member_id for update;
    insert into public.member_obligations (member_id, cycle_id, amount)
    values (active_member.member_id, cycle_id, flat_amount)
    returning id into obligation_id;

    insert into public.member_advances (member_id)
    values (active_member.member_id)
    on conflict (member_id) do update set updated_at = now()
    returning id into member_advance_id;
    perform 1 from public.member_advances where id = member_advance_id for update;

    amount_due := flat_amount;
    for advance_credit in
      select transaction.id,
        transaction.amount - coalesce(sum(allocation.amount), 0) as available
      from public.advance_transactions transaction
      left join public.payment_allocations allocation
        on allocation.source_advance_transaction_id = transaction.id
      where transaction.advance_id = member_advance_id
      group by transaction.id, transaction.amount, transaction.created_at
      having transaction.amount - coalesce(sum(allocation.amount), 0) > 0
      order by transaction.created_at, transaction.id
    loop
      exit when amount_due = 0;
      amount_available := advance_credit.available;
      amount_to_allocate := least(amount_due, amount_available);
      insert into public.payment_allocations (source_advance_transaction_id, target_type, target_id, amount)
      values (advance_credit.id, 'obligation', obligation_id, amount_to_allocate);
      amount_due := amount_due - amount_to_allocate;
    end loop;
    amount_applied := flat_amount - amount_due;
    if amount_applied > 0 then
      update public.member_advances
      set cached_balance = cached_balance - amount_applied, updated_at = now()
      where id = member_advance_id;
    end if;
  end loop;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (actor_id, 'cycle.created', 'contribution_cycle', cycle_id, jsonb_build_object('amount', flat_amount, 'label', cycle_label));

  return cycle_id;
end;
$$;

create or replace function public.record_member_payment(
  target_member_id uuid,
  payment_amount bigint,
  payment_method public.payment_method,
  payment_reference text,
  remainder_choice text,
  overdraft_repayment bigint default 0,
  overdraft_facility_id uuid default null,
  wallet_credit_to_use bigint default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  actor_member_id uuid;
  payment_id uuid;
  obligation record;
  due_amount bigint;
  remaining_payment bigint;
  amount_to_allocate bigint;
  advance_id uuid;
  wallet_id uuid;
  wallet_transaction_id uuid;
  wallet_balance bigint;
  remaining_credit bigint;
  facility_balance bigint;
begin
  if payment_amount <= 0 then raise exception 'Payment amount must be positive'; end if;
  if remainder_choice not in ('advance', 'credit') then raise exception 'Choose advance or credit'; end if;
  if overdraft_repayment < 0 or overdraft_repayment > payment_amount then raise exception 'Invalid overdraft repayment'; end if;
  if wallet_credit_to_use < 0 then raise exception 'Invalid wallet credit amount'; end if;

  select id into actor_member_id from public.members where profile_id = actor_id;
  if not exists (select 1 from public.profiles where id = actor_id and status = 'active') then
    raise exception 'Only active members can record payments';
  end if;
  if target_member_id is distinct from actor_member_id
     and not public.has_permission(actor_id, 'payments.manage') then
    raise exception 'Permission denied';
  end if;
  perform 1 from public.members where id = target_member_id for update;

  if overdraft_repayment > 0 then
    select cached_balance into facility_balance
    from public.overdraft_facilities
    where id = overdraft_facility_id and member_id = target_member_id and status = 'open'
    for update;
    if facility_balance is null or overdraft_repayment > facility_balance then
      raise exception 'Overdraft repayment exceeds the open balance';
    end if;
  end if;

  insert into public.payments (member_id, amount, method, reference, recorded_by)
  values (target_member_id, payment_amount, payment_method, nullif(payment_reference, ''), actor_id)
  returning id into payment_id;

  remaining_credit := wallet_credit_to_use;
  if remaining_credit > 0 then
    select id, cached_balance into wallet_id, wallet_balance
    from public.member_wallets where member_id = target_member_id for update;
    if wallet_id is null or remaining_credit > wallet_balance then
      raise exception 'Selected amount exceeds available credit';
    end if;
    insert into public.wallet_transactions (wallet_id, payment_id, transaction_type, amount)
    values (wallet_id, payment_id, 'debit', remaining_credit)
    returning id into wallet_transaction_id;
    update public.member_wallets
    set cached_balance = cached_balance - remaining_credit, updated_at = now()
    where id = wallet_id;

    for obligation in
      select due.id,
        due.amount - coalesce((
          select sum(allocation.amount) from public.payment_allocations allocation
          where allocation.target_type = 'obligation' and allocation.target_id = due.id
        ), 0) as outstanding
      from public.member_obligations due
      where due.member_id = target_member_id
        and due.amount > coalesce((
          select sum(allocation.amount) from public.payment_allocations allocation
          where allocation.target_type = 'obligation' and allocation.target_id = due.id
        ), 0)
      order by due.created_at, due.id
      for update of due
    loop
      exit when remaining_credit = 0;
      amount_to_allocate := least(remaining_credit, obligation.outstanding);
      insert into public.payment_allocations (payment_id, source_wallet_transaction_id, target_type, target_id, amount)
      values (payment_id, wallet_transaction_id, 'obligation', obligation.id, amount_to_allocate);
      remaining_credit := remaining_credit - amount_to_allocate;
    end loop;
    if remaining_credit > 0 then raise exception 'Selected credit exceeds outstanding dues'; end if;
  end if;

  remaining_payment := payment_amount;
  if overdraft_repayment > 0 then
    insert into public.overdraft_transactions (facility_id, transaction_type, amount, payment_id, recorded_by)
    values (overdraft_facility_id, 'repayment', overdraft_repayment, payment_id, actor_id);
    update public.overdraft_facilities
      set cached_balance = cached_balance - overdraft_repayment,
          status = case when cached_balance - overdraft_repayment = 0 then 'closed'::public.overdraft_status else status end,
          closed_at = case when cached_balance - overdraft_repayment = 0 then now() else closed_at end
      where id = overdraft_facility_id;
    insert into public.payment_allocations (payment_id, target_type, target_id, amount)
    values (payment_id, 'overdraft', overdraft_facility_id, overdraft_repayment);
    remaining_payment := remaining_payment - overdraft_repayment;
  end if;

  for obligation in
    select due.id, due.amount - coalesce((
      select sum(allocation.amount) from public.payment_allocations allocation
      where allocation.target_type = 'obligation' and allocation.target_id = due.id
    ), 0) as outstanding
    from public.member_obligations due
    where due.member_id = target_member_id
      and due.amount > coalesce((
        select sum(allocation.amount) from public.payment_allocations allocation
        where allocation.target_type = 'obligation' and allocation.target_id = due.id
      ), 0)
    order by due.created_at, due.id
    for update of due
  loop
    exit when remaining_payment = 0;
    due_amount := obligation.outstanding;
    amount_to_allocate := least(remaining_payment, due_amount);
    insert into public.payment_allocations (payment_id, target_type, target_id, amount)
    values (payment_id, 'obligation', obligation.id, amount_to_allocate);
    remaining_payment := remaining_payment - amount_to_allocate;
  end loop;

  if remaining_payment > 0 and remainder_choice = 'advance' then
    insert into public.member_advances (member_id)
    values (target_member_id)
    on conflict (member_id) do update set updated_at = now()
    returning id into advance_id;
    insert into public.advance_transactions (advance_id, payment_id, amount)
    values (advance_id, payment_id, remaining_payment);
    update public.member_advances set cached_balance = cached_balance + remaining_payment, updated_at = now() where id = advance_id;
    insert into public.payment_allocations (payment_id, target_type, target_id, amount)
    values (payment_id, 'advance', advance_id, remaining_payment);
  elsif remaining_payment > 0 then
    insert into public.member_wallets (member_id)
    values (target_member_id)
    on conflict (member_id) do update set updated_at = now()
    returning id into wallet_id;
    insert into public.wallet_transactions (wallet_id, payment_id, transaction_type, amount)
    values (wallet_id, payment_id, 'credit', remaining_payment);
    update public.member_wallets set cached_balance = cached_balance + remaining_payment, updated_at = now() where id = wallet_id;
    insert into public.payment_allocations (payment_id, target_type, target_id, amount)
    values (payment_id, 'credit', wallet_id, remaining_payment);
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (actor_id, 'payment.recorded', 'payment', payment_id, jsonb_build_object('member_id', target_member_id, 'amount', payment_amount));

  return payment_id;
end;
$$;

create or replace function public.authorize_overdraft(
  target_member_id uuid,
  facility_limit bigint,
  approval_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  facility_id uuid;
begin
  if not public.has_permission(actor_id, 'overdrafts.authorize') then raise exception 'Permission denied'; end if;
  if facility_limit <= 0 or length(trim(approval_reason)) = 0 then raise exception 'A positive limit and reason are required'; end if;
  insert into public.overdraft_facilities (member_id, authorized_limit, approved_by, reason)
  values (target_member_id, facility_limit, actor_id, approval_reason)
  returning id into facility_id;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (actor_id, 'overdraft.authorized', 'overdraft_facility', facility_id, jsonb_build_object('member_id', target_member_id, 'limit', facility_limit));
  return facility_id;
end;
$$;

create or replace function public.draw_overdraft(target_facility_id uuid, draw_amount bigint)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  facility public.overdraft_facilities%rowtype;
  actor_member_id uuid;
  transaction_id uuid;
begin
  select * into facility from public.overdraft_facilities where id = target_facility_id for update;
  select id into actor_member_id from public.members where profile_id = actor_id;
  if facility.id is null or (facility.member_id <> actor_member_id and not public.has_permission(actor_id, 'overdrafts.authorize')) then
    raise exception 'Permission denied';
  end if;
  if facility.status <> 'open' or draw_amount <= 0 or facility.cached_balance + draw_amount > facility.authorized_limit then
    raise exception 'Draw exceeds the available authorized limit';
  end if;
  insert into public.overdraft_transactions (facility_id, transaction_type, amount, recorded_by)
  values (target_facility_id, 'draw', draw_amount, actor_id)
  returning id into transaction_id;
  update public.overdraft_facilities set cached_balance = cached_balance + draw_amount where id = target_facility_id;
  return transaction_id;
end;
$$;

create or replace function public.create_bus_booking(target_schedule_id uuid, requested_seats integer)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  actor_member_id uuid;
  booking_id uuid;
  capacity_total integer;
  booked_total integer;
begin
  select id into actor_member_id from public.members where profile_id = actor_id;
  if actor_member_id is null or requested_seats <= 0 then raise exception 'Invalid member or seat count'; end if;
  select bus.capacity into capacity_total
  from public.bus_schedules schedule join public.buses bus on bus.id = schedule.bus_id
  where schedule.id = target_schedule_id and bus.active
  for update of bus;
  if capacity_total is null then raise exception 'Schedule is unavailable'; end if;
  select coalesce(sum(seats), 0) into booked_total
  from public.bus_bookings
  where schedule_id = target_schedule_id and status in ('pending', 'approved');
  if booked_total + requested_seats > capacity_total then raise exception 'Not enough seats remain'; end if;
  insert into public.bus_bookings (schedule_id, member_id, seats)
  values (target_schedule_id, actor_member_id, requested_seats)
  returning id into booking_id;
  return booking_id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.members enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_permissions enable row level security;
alter table public.contribution_cycles enable row level security;
alter table public.member_obligations enable row level security;
alter table public.payments enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.member_advances enable row level security;
alter table public.advance_transactions enable row level security;
alter table public.member_wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.overdraft_facilities enable row level security;
alter table public.overdraft_transactions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.welfare_requests enable row level security;
alter table public.welfare_expenses enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_logs enable row level security;
alter table public.buses enable row level security;
alter table public.drivers enable row level security;
alter table public.bus_schedules enable row level security;
alter table public.bus_bookings enable row level security;

create policy "Profiles readable by self or member managers" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_permission(auth.uid(), 'members.manage'));
create policy "Profiles updateable by member managers" on public.profiles for update to authenticated
  using (public.has_permission(auth.uid(), 'members.manage')) with check (public.has_permission(auth.uid(), 'members.manage'));
create policy "Members readable by self or member managers" on public.members for select to authenticated
  using (profile_id = auth.uid() or public.has_permission(auth.uid(), 'members.manage'));
create policy "Members manageable by authorized staff" on public.members for all to authenticated
  using (public.has_permission(auth.uid(), 'members.manage')) with check (public.has_permission(auth.uid(), 'members.manage'));

create policy "Roles readable by authenticated" on public.roles for select to authenticated using (true);
create policy "Permissions readable by authenticated" on public.permissions for select to authenticated using (true);
create policy "Role permissions readable by authenticated" on public.role_permissions for select to authenticated using (true);
create policy "User roles readable by self or access managers" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_permission(auth.uid(), 'access.manage'));
create policy "User roles managed by access managers" on public.user_roles for all to authenticated
  using (public.has_permission(auth.uid(), 'access.manage')) with check (public.has_permission(auth.uid(), 'access.manage'));
create policy "User permission overrides readable by access managers" on public.user_permissions for select to authenticated
  using (user_id = auth.uid() or public.has_permission(auth.uid(), 'access.manage'));
create policy "User permission overrides managed by access managers" on public.user_permissions for all to authenticated
  using (public.has_permission(auth.uid(), 'access.manage')) with check (public.has_permission(auth.uid(), 'access.manage'));

create policy "Active users can read cycles" on public.contribution_cycles for select to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and status = 'active'));
create policy "Cycle managers can manage cycles" on public.contribution_cycles for all to authenticated
  using (public.has_permission(auth.uid(), 'contributions.manage')) with check (public.has_permission(auth.uid(), 'contributions.manage'));
create policy "Obligations readable by owner or payment staff" on public.member_obligations for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'payments.manage'));
create policy "Obligations managed by contribution staff" on public.member_obligations for all to authenticated
  using (public.has_permission(auth.uid(), 'contributions.manage')) with check (public.has_permission(auth.uid(), 'contributions.manage'));
create policy "Payments readable by owner or payment staff" on public.payments for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'payments.manage'));
create policy "Payments managed by payment staff" on public.payments for all to authenticated
  using (public.has_permission(auth.uid(), 'payments.manage')) with check (public.has_permission(auth.uid(), 'payments.manage'));
create policy "Allocations readable by owner or payment staff" on public.payment_allocations for select to authenticated
  using (exists (
    select 1 from public.payments payment join public.members member on member.id = payment.member_id
    where payment.id = payment_id and (member.profile_id = auth.uid() or public.has_permission(auth.uid(), 'payments.manage'))
  ) or exists (
    select 1 from public.member_obligations obligation join public.members member on member.id = obligation.member_id
    where target_type = 'obligation' and obligation.id = target_id and member.profile_id = auth.uid()
  ) or public.has_permission(auth.uid(), 'payments.manage'));
create policy "Wallet readable by owner or credit staff" on public.member_wallets for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'credits.manage'));
create policy "Wallet transactions readable by owner or credit staff" on public.wallet_transactions for select to authenticated
  using (exists (
    select 1 from public.member_wallets wallet join public.members member on member.id = wallet.member_id
    where wallet.id = wallet_id and (member.profile_id = auth.uid() or public.has_permission(auth.uid(), 'credits.manage'))
  ));
create policy "Advances readable by owner or credit staff" on public.member_advances for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'credits.manage'));
create policy "Advance transactions readable by owner or credit staff" on public.advance_transactions for select to authenticated
  using (exists (
    select 1 from public.member_advances advance join public.members member on member.id = advance.member_id
    where advance.id = advance_id and (member.profile_id = auth.uid() or public.has_permission(auth.uid(), 'credits.manage'))
  ));
create policy "Overdrafts readable by owner or approvers" on public.overdraft_facilities for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'overdrafts.authorize'));
create policy "Overdraft transactions readable by owner or approvers" on public.overdraft_transactions for select to authenticated
  using (exists (
    select 1 from public.overdraft_facilities facility join public.members member on member.id = facility.member_id
    where facility.id = facility_id and (member.profile_id = auth.uid() or public.has_permission(auth.uid(), 'overdrafts.authorize'))
  ));
create policy "Audit logs readable by report viewers" on public.audit_logs for select to authenticated
  using (public.has_permission(auth.uid(), 'reports.view'));
create policy "Welfare requests readable by owner or managers" on public.welfare_requests for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'assistance.manage'));
create policy "Expenses readable by expense managers" on public.welfare_expenses for select to authenticated
  using (public.has_permission(auth.uid(), 'expenses.manage'));
create policy "Notifications readable by authenticated" on public.notifications for select to authenticated using (true);
create policy "Buses readable by authenticated" on public.buses for select to authenticated using (true);
create policy "Drivers readable by transport managers" on public.drivers for select to authenticated
  using (public.has_permission(auth.uid(), 'transport.manage'));
create policy "Schedules readable by authenticated" on public.bus_schedules for select to authenticated using (true);
create policy "Bookings readable by owner or transport managers" on public.bus_bookings for select to authenticated
  using (exists (select 1 from public.members where id = member_id and profile_id = auth.uid()) or public.has_permission(auth.uid(), 'transport.manage'));

grant usage on schema public to anon, authenticated;
grant select on public.roles, public.permissions, public.role_permissions to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.members to authenticated;
grant select, insert, update, delete on public.user_roles, public.user_permissions to authenticated;
grant select, insert, update, delete on public.contribution_cycles, public.member_obligations, public.payments to authenticated;
grant select on public.payment_allocations, public.advance_transactions, public.wallet_transactions, public.overdraft_transactions to authenticated;
grant select on public.member_advances, public.member_wallets, public.overdraft_facilities to authenticated;
grant select on public.audit_logs, public.welfare_requests, public.welfare_expenses, public.notifications, public.notification_logs to authenticated;
grant select on public.buses, public.drivers, public.bus_schedules, public.bus_bookings to authenticated;
grant insert on public.bus_bookings to authenticated;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
revoke all on function public.create_contribution_cycle(text, date, bigint) from public, anon;
revoke all on function public.record_member_payment(uuid, bigint, public.payment_method, text, text, bigint, uuid, bigint) from public, anon;
revoke all on function public.authorize_overdraft(uuid, bigint, text) from public, anon;
revoke all on function public.draw_overdraft(uuid, bigint) from public, anon;
revoke all on function public.create_bus_booking(uuid, integer) from public, anon;
grant execute on function public.create_contribution_cycle(text, date, bigint) to authenticated;
grant execute on function public.record_member_payment(uuid, bigint, public.payment_method, text, text, bigint, uuid, bigint) to authenticated;
grant execute on function public.authorize_overdraft(uuid, bigint, text) to authenticated;
grant execute on function public.draw_overdraft(uuid, bigint) to authenticated;
grant execute on function public.create_bus_booking(uuid, integer) to authenticated;