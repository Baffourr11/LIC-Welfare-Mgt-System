create or replace function public.send_community_notification(
  notification_title text,
  notification_body text,
  permission_key text,
  target_member_id uuid default null
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  created_notification_id uuid;
  recipient_count integer := 0;
begin
  if auth.uid() is null or length(trim(coalesce(notification_title, ''))) not between 1 and 120
    or length(trim(coalesce(notification_body, ''))) not between 1 and 4000 then
    raise exception 'A signed-in user and valid notification title and message are required.';
  end if;

  if permission_key is null or permission_key not in ('events.manage', 'giving.manage', 'volunteers.manage', 'facilities.manage')
    or not public.has_permission(auth.uid(), permission_key) then
    raise exception 'You do not have permission to send this community notification.';
  end if;

  insert into public.notifications (title, body, created_by)
  values (trim(notification_title), trim(notification_body), auth.uid())
  returning id into created_notification_id;

  insert into public.notification_logs (notification_id, member_id, status)
  select created_notification_id, member.id, 'queued'
  from public.members member
  join public.profiles profile on profile.id = member.profile_id and profile.status = 'active'
  left join public.member_preferences preferences on preferences.profile_id = profile.id
  where (target_member_id is null or member.id = target_member_id)
    and coalesce(preferences.in_app_notifications, true);

  get diagnostics recipient_count = row_count;
  return recipient_count;
end;
$$;

revoke all on function public.send_community_notification(text, text, text, uuid) from public, anon;
grant execute on function public.send_community_notification(text, text, text, uuid) to authenticated;
