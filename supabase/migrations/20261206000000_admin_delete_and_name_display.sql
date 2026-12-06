-- Admin "Remove" (full account wipe) + make the display name follow a user's
-- real name everywhere.
--
-- Two things ship here:
--
-- 1. admin_delete_user(password, user_id)
--    The admin panel already had ban (blocks login, hides from leaderboards).
--    This is the harder action: the account disappears from EVERYTHING —
--    friends, league, friends-race, search, reports, inventory — and the auth
--    identity is removed so they cannot log back in.
--
--    Most child tables CASCADE off public.users, but three do not
--    (leaderboard_memberships, xp_events, abuse_signals are ON DELETE NO
--    ACTION) and onboarding_review has no FK at all, so those are cleared
--    first — otherwise the delete is blocked and/or the user keeps showing up
--    in the league. public.users has NO foreign key to auth.users, so the auth
--    row is deleted explicitly too (ban-style auth access, confirmed the
--    postgres owner can DELETE auth.users).
--
-- 2. display_name now = full name, falling back to @username.
--    get_leaderboard / list_friends / get_friends_race / search_users all
--    computed display_name as coalesce(nullif(username,''), first_name) — i.e.
--    they ALWAYS showed the @username, so changing your name in Settings never
--    showed up in league or friends. They now derive the shown name from
--    first_name + last_name (live from public.users), falling back to the
--    username when no name is set. The public profile already read the real
--    name, so it is unchanged.

-- ============================================================================
-- 1. Full account deletion
-- ============================================================================
create or replace function public.admin_delete_user(p_password text, p_user_id uuid)
returns json
language plpgsql
security definer
set search_path to 'public', 'extensions', 'auth'
as $$
declare
  v_email text;
begin
  perform public._admin_check(p_password);

  select email into v_email from public.users where id = p_user_id;
  if v_email is null then
    raise exception 'User not found';
  end if;

  -- Tables that do NOT cascade from public.users (NO ACTION FK, or no FK at
  -- all). Clearing them first unblocks the users delete and removes every
  -- trace that would otherwise keep the account visible in the league or in
  -- XP history / moderation.
  delete from public.leaderboard_memberships where user_id = p_user_id;
  delete from public.xp_events             where user_id = p_user_id;
  delete from public.abuse_signals         where user_id = p_user_id;
  delete from public.onboarding_review     where user_id = p_user_id;

  -- Everything else cascades off this one row (friendships, habits,
  -- habit_completions, user_inventory, user_equipped, user_rewards,
  -- quest_claims, notifications, push_subscriptions, push_log, reports,
  -- user_blocks, daily_logs, focus_sessions, billing_subscriptions,
  -- shop_wishlist, onboarding_responses).
  delete from public.users where id = p_user_id;

  -- public.users has no FK to auth.users, so the auth identity must be removed
  -- separately. This is what actually makes them gone — no login, no refresh.
  delete from auth.users where id = p_user_id;

  return json_build_object('deleted', true, 'user_id', p_user_id, 'email', v_email);
end;
$$;

revoke all on function public.admin_delete_user(text, uuid) from public;
grant execute on function public.admin_delete_user(text, uuid) to anon, authenticated;

-- ============================================================================
-- 2. display_name = full name, fallback @username
-- ============================================================================

-- ---- get_leaderboard ---------------------------------------------------------
create or replace function public.get_leaderboard()
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_user uuid := auth.uid();
  v_gid bigint; v_pid bigint; v_tier int; v_gidx int; v_ends timestamptz; v_starts timestamptz;
  v_size int; v_p int; v_d int; v_pd int[]; v_json json;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;

  perform public.lb_ensure_membership(v_user);

  select g.id, g.period_id, g.tier, g.group_index, p.ends_at, p.starts_at
    into v_gid, v_pid, v_tier, v_gidx, v_ends, v_starts
  from public.leaderboard_memberships m
  join public.leaderboard_groups g on g.id = m.group_id
  join public.leaderboard_periods p on p.id = g.period_id
  where m.user_id = v_user and p.status in ('active','closing')
  limit 1;

  if v_gid is null then
    return json_build_object('status','not_in_league');
  end if;

  select count(*) into v_size from public.leaderboard_memberships where group_id = v_gid;
  select promote_count, demote_count into v_p, v_d from public.leaderboard_tier_config where tier = v_tier;
  v_pd := public._lb_pd(v_size, coalesce(v_p,4), coalesce(v_d,4));
  v_p := v_pd[1]; v_d := v_pd[2];

  with last_ev as (
    select user_id, max(created_at) as last_ev
    from public.xp_events where created_at >= v_starts group by user_id
  ),
  rows as (
    select m.user_id, m.period_xp,
      row_number() over (order by m.period_xp desc, le.last_ev asc nulls last, m.user_id asc) as rnk,
      u.username, u.first_name, u.last_name, u.equipped_icon, u.equipped_title,
      u.selected_main_color, u.current_streak, u.leaderboard_tier, u.avatar_id
    from public.leaderboard_memberships m
    join public.users u on u.id = m.user_id
    left join last_ev le on le.user_id = m.user_id
    where m.group_id = v_gid
  )
  select json_build_object(
    'status','ok', 'period_id', v_pid, 'ends_at', v_ends,
    'tier', v_tier, 'tier_name', (select name from public.leaderboard_tier_config where tier = v_tier),
    'group_index', v_gidx, 'member_count', v_size,
    'promote_count', v_p, 'demote_count', v_d,
    'rows', coalesce(json_agg(json_build_object(
        'rank', rnk, 'user_id', user_id, 'is_me', (user_id = v_user),
        'display_name', coalesce(nullif(btrim(coalesce(first_name,'') || ' ' || coalesce(last_name,'')), ''), nullif(username,'')),
        'username', username, 'equipped_icon', equipped_icon, 'equipped_title', equipped_title,
        'main_color', selected_main_color, 'streak', current_streak, 'tier', leaderboard_tier,
        'avatar_id', avatar_id,
        'period_xp', period_xp,
        'zone', case when rnk <= v_p then 'promotion'
                     when rnk > v_size - v_d then 'demotion'
                     else 'holding' end
      ) order by rnk), '[]'::json)
  ) into v_json from rows;

  return v_json;
end $function$;

-- ---- list_friends -----------------------------------------------------------
create or replace function public.list_friends()
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_me uuid := auth.uid(); v_json json;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  select coalesce(json_agg(row order by lower(coalesce(display_name,'~'))), '[]'::json) into v_json
  from (
    select
      u.username,
      coalesce(nullif(btrim(coalesce(u.first_name,'') || ' ' || coalesce(u.last_name,'')), ''), nullif(u.username,'')) as display_name,
      u.first_name, u.avatar_id, u.selected_main_color as main_color,
      u.leaderboard_tier, u.current_streak, u.is_public,
      public._fr_period_xp(u.id) as period_xp
    from public.friendships f
    join public.users u on u.id = case when f.a_id = v_me then f.b_id else f.a_id end
    where f.status = 'accepted' and (f.a_id = v_me or f.b_id = v_me)
      and u.banned_at is null
  ) row;
  return v_json;
end $function$;

-- ---- get_friends_race -------------------------------------------------------
create or replace function public.get_friends_race()
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_me uuid := auth.uid();
  v_starts timestamptz; v_ends timestamptz; v_pid bigint;
  v_rows json; v_my_rank int; v_count int;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;

  select p.id, p.starts_at, p.ends_at into v_pid, v_starts, v_ends
  from public.leaderboard_periods p
  where p.status in ('active','closing')
  order by p.starts_at desc limit 1;

  with racers as (
    select v_me as uid
    union
    select case when f.a_id = v_me then f.b_id else f.a_id end
    from public.friendships f
    where f.status = 'accepted' and (f.a_id = v_me or f.b_id = v_me)
  ),
  scored as (
    select u.id,
      u.username,
      coalesce(nullif(btrim(coalesce(u.first_name,'') || ' ' || coalesce(u.last_name,'')), ''), nullif(u.username,'')) as display_name,
      u.first_name, u.avatar_id, u.selected_main_color as main_color,
      u.current_streak, u.leaderboard_tier,
      public._fr_period_xp(u.id) as period_xp,
      (u.id = v_me) as is_me
    from racers r
    join public.users u on u.id = r.uid
    where u.banned_at is null
  ),
  ranked as (
    select *, row_number() over (order by period_xp desc, current_streak desc, lower(display_name) asc) as rank
    from scored
  )
  select
    coalesce(json_agg(json_build_object(
      'rank', rank, 'username', username, 'display_name', display_name,
      'first_name', first_name, 'avatar_id', avatar_id, 'main_color', main_color,
      'current_streak', current_streak, 'leaderboard_tier', leaderboard_tier,
      'period_xp', period_xp, 'is_me', is_me) order by rank), '[]'::json),
    max(case when is_me then rank end),
    count(*)
  into v_rows, v_my_rank, v_count
  from ranked;

  return json_build_object(
    'period_id', v_pid, 'starts_at', v_starts, 'ends_at', v_ends,
    'my_rank', v_my_rank, 'racer_count', v_count, 'rows', v_rows);
end $function$;

-- ---- search_users -----------------------------------------------------------
create or replace function public.search_users(p_query text)
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_me uuid := auth.uid();
  v_q text := trim(coalesce(p_query, ''));
  v_json json;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  if length(v_q) < 2 then return '[]'::json; end if;
  v_q := replace(replace(v_q, '%', ''), '_', '');
  if length(v_q) < 2 then return '[]'::json; end if;

  select coalesce(json_agg(row order by rel_rank, lower(display_name)), '[]'::json) into v_json
  from (
    select
      u.username,
      coalesce(nullif(btrim(coalesce(u.first_name,'') || ' ' || coalesce(u.last_name,'')), ''), nullif(u.username,'')) as display_name,
      u.first_name, u.avatar_id, u.selected_main_color as main_color,
      u.leaderboard_tier, u.current_streak,
      case
        when exists (select 1 from public.friendships f
                     where f.status='accepted'
                       and ((f.a_id=v_me and f.b_id=u.id) or (f.a_id=u.id and f.b_id=v_me)))
          then 'friends'
        when exists (select 1 from public.friendships f
                     where f.status='pending' and f.requested_by=v_me
                       and ((f.a_id=v_me and f.b_id=u.id) or (f.a_id=u.id and f.b_id=v_me)))
          then 'outgoing'
        when exists (select 1 from public.friendships f
                     where f.status='pending' and f.requested_by=u.id
                       and ((f.a_id=v_me and f.b_id=u.id) or (f.a_id=u.id and f.b_id=v_me)))
          then 'incoming'
        else 'none'
      end as relationship,
      case when lower(u.username) = lower(v_q) then 0
           when lower(u.username) like lower(v_q) || '%' then 1
           else 2 end as rel_rank
    from public.users u
    where u.id <> v_me
      and coalesce(u.is_public, true)
      and u.banned_at is null
      and not coalesce(u.shadow_flagged, false)
      and not public._fr_blocked(v_me, u.id)
      and (u.username ilike '%' || v_q || '%' or u.first_name ilike '%' || v_q || '%' or u.last_name ilike '%' || v_q || '%')
    limit 20
  ) row;
  return v_json;
end $function$;
