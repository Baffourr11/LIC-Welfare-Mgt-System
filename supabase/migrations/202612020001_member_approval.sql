create or replace function public.approve_member(target_member_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  target_profile_id uuid;
begin
  if not public.has_permission(actor_id, 'members.manage') then
    raise exception 'Permission denied';
  end if;

  select profile_id into target_profile_id
  from public.members
  where id = target_member_id
  for update;

  if target_profile_id is null then
    raise exception 'Member not found';
  end if;

  update public.profiles
  set status = 'active', updated_at = now()
  where id = target_profile_id and status = 'pending';

  if not found then
    raise exception 'Member is not pending approval';
  end if;

  update public.members
  set approved_by = actor_id, approved_at = now()
  where id = target_member_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id)
  values (actor_id, 'member.approved', 'member', target_member_id);
end;
$$;

revoke all on function public.approve_member(uuid) from public, anon;
grant execute on function public.approve_member(uuid) to authenticated;

create policy "Outstanding readable by contribution or report staff"
  on public.member_obligations for select to authenticated
  using (
    public.has_permission(auth.uid(), 'contributions.manage')
    or public.has_permission(auth.uid(), 'reports.view')
  );

create policy "Credit balances readable by credit or report staff"
  on public.member_wallets for select to authenticated
  using (
    public.has_permission(auth.uid(), 'credits.manage')
    or public.has_permission(auth.uid(), 'reports.view')
  );

create policy "Advance balances readable by credit or report staff"
  on public.member_advances for select to authenticated
  using (
    public.has_permission(auth.uid(), 'credits.manage')
    or public.has_permission(auth.uid(), 'reports.view')
  );

create policy "Overdraft facilities readable by report staff"
  on public.overdraft_facilities for select to authenticated
  using (public.has_permission(auth.uid(), 'reports.view'));