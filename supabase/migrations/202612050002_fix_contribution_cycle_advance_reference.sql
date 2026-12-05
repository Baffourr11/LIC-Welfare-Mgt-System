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
