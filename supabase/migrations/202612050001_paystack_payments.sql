create table public.paystack_payment_intents (
  reference text primary key,
  member_id uuid not null references public.members(id),
  amount bigint not null check (amount > 0),
  currency text not null check (currency = 'GHS'),
  remainder_choice text not null check (remainder_choice in ('advance', 'credit')),
  wallet_credit_to_use bigint not null default 0 check (wallet_credit_to_use >= 0),
  status text not null default 'pending' check (status in ('pending', 'verified', 'completed', 'failed')),
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  completed_at timestamptz
);

alter table public.paystack_payment_intents enable row level security;
revoke all on public.paystack_payment_intents from public, anon, authenticated;
grant all on public.paystack_payment_intents to service_role;

create unique index payments_gateway_reference_unique
  on public.payments (reference)
  where method = 'gateway' and reference is not null;

create or replace function public.consume_verified_paystack_intent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  intent public.paystack_payment_intents%rowtype;
begin
  if new.method <> 'gateway' then
    return new;
  end if;

  select * into intent
  from public.paystack_payment_intents
  where reference = new.reference
  for update;

  if intent.reference is null
    or intent.status <> 'verified'
    or intent.member_id <> new.member_id
    or intent.amount <> new.amount then
    raise exception 'Paystack payment is not verified for this member and amount';
  end if;

  update public.paystack_payment_intents
  set status = 'completed', completed_at = now()
  where reference = intent.reference;

  return new;
end;
$$;

revoke all on function public.consume_verified_paystack_intent() from public, anon, authenticated;
create trigger payments_consume_verified_paystack_intent
before insert on public.payments
for each row execute function public.consume_verified_paystack_intent();

create or replace function public.complete_paystack_payment(payment_reference text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  intent public.paystack_payment_intents%rowtype;
  member_profile_id uuid;
  payment_id uuid;
  wallet_balance bigint;
  outstanding_dues bigint;
  wallet_credit_to_apply bigint;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Permission denied';
  end if;

  select * into intent
  from public.paystack_payment_intents
  where reference = payment_reference
  for update;

  if intent.reference is null then
    raise exception 'Paystack payment intent not found';
  end if;

  if intent.status = 'completed' then
    select id into payment_id
    from public.payments
    where method = 'gateway' and reference = payment_reference;
    return payment_id;
  end if;
  if intent.status <> 'verified' then
    raise exception 'Paystack payment is not verified';
  end if;

  select profile_id into member_profile_id
  from public.members
  where id = intent.member_id;
  if member_profile_id is null then
    raise exception 'Member account not found';
  end if;

  perform 1 from public.members where id = intent.member_id for update;
  select cached_balance into wallet_balance
  from public.member_wallets
  where member_id = intent.member_id;
  select coalesce(sum(greatest(
    obligation.amount - coalesce(allocations.amount, 0),
    0
  )), 0) into outstanding_dues
  from public.member_obligations obligation
  left join lateral (
    select sum(allocation.amount) as amount
    from public.payment_allocations allocation
    where allocation.target_type = 'obligation'
      and allocation.target_id = obligation.id
  ) allocations on true
  where obligation.member_id = intent.member_id;
  wallet_credit_to_apply := least(
    intent.wallet_credit_to_use,
    coalesce(wallet_balance, 0),
    coalesce(outstanding_dues, 0)
  );

  perform set_config('request.jwt.claim.sub', member_profile_id::text, true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', member_profile_id, 'role', 'service_role', 'aud', 'authenticated')::text,
    true
  );

  payment_id := public.record_member_payment(
    intent.member_id,
    intent.amount,
    'gateway',
    intent.reference,
    intent.remainder_choice,
    0,
    null,
    wallet_credit_to_apply
  );
  return payment_id;
end;
$$;

revoke all on function public.complete_paystack_payment(text) from public, anon, authenticated;
grant execute on function public.complete_paystack_payment(text) to service_role;
