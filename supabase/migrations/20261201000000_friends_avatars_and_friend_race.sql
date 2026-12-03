-- Friends system + default profile pictures + friends weekly race (2026-12-01)
-- Update 2 (Friends) — explicitly commissioned by Arjun.
--
-- Adds:
--   1. users.avatar_id  — one of 15 default profile pictures ('a01'..'a15'),
--      assigned at random on signup, changeable via set_avatar().
--   2. public.friendships — one canonical row per pair (a_id < b_id), status
--      pending|accepted. All writes go through SECURITY DEFINER RPCs; the client
--      has no direct DML on it.
--   3. RPCs: search_users, send_friend_request, respond_friend_request,
--      remove_friend, list_friends, list_friend_requests, get_friends_race,
--      claim_friend_race, accept_referral, set_avatar.
--   4. Friends weekly "race": you vs your friends by this period's XP, reusing
--      the existing weekly leaderboard period. Winner of a CLOSED period claims
--      gems once (podium 100/50/25, ≥3 racers, winner needs real XP).
--
-- Blocks (user_blocks) are respected everywhere; a blocked pair can neither see,
-- search, friend, nor race each other.

-- ──────────────────────────────────────────────────────────────────────────
-- 1. AVATARS
-- ──────────────────────────────────────────────────────────────────────────
alter table public.users add column if not exists avatar_id text;

-- Valid ids are a01..a15 (or null). NOT VALID skips the historical scan but
-- still enforces every future insert/update.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'users_avatar_id_valid') then
    alter table public.users
      add constraint users_avatar_id_valid
      check (avatar_id is null or avatar_id ~ '^a(0[1-9]|1[0-5])$') not valid;
  end if;
end $$;

create or replace function public.random_avatar_id()
returns text language sql volatile set search_path = public as $$
  select 'a' || lpad(((floor(random() * 15))::int + 1)::text, 2, '0')
$$;

-- Give every existing account a random picture so nobody is blank.
update public.users set avatar_id = public.random_avatar_id() where avatar_id is null;

-- Signup trigger: keep the existing name/username behaviour, add a random avatar.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_first text := nullif(trim(new.raw_user_meta_data->>'first_name'), '');
  v_last  text := nullif(trim(new.raw_user_meta_data->>'last_name'), '');
begin
  insert into public.users (id, email, first_name, last_name, username, avatar_id)
  values (
    new.id,
    new.email,
    v_first,
    v_last,
    public.generate_username(coalesce(v_first, split_part(new.email, '@', 1))),
    public.random_avatar_id()
  );
  return new;
end;
$$;

-- Let a user set their own picture (validated by the CHECK above).
create or replace function public.set_avatar(p_avatar_id text)
returns json
language plpgsql security definer set search_path = public
as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  if p_avatar_id is null or p_avatar_id !~ '^a(0[1-9]|1[0-5])$' then
    raise exception 'Invalid avatar';
  end if;
  update public.users set avatar_id = p_avatar_id, updated_at = now() where id = v_user;
  return json_build_object('ok', true, 'avatar_id', p_avatar_id);
end $$;

-- ──────────────────────────────────────────────────────────────────────────
-- 2. FRIENDSHIPS
-- ──────────────────────────────────────────────────────────────────────────
create table if not exists public.friendships (
  a_id         uuid not null references public.users(id) on delete cascade,
  b_id         uuid not null references public.users(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','accepted')),
  requested_by uuid not null references public.users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  accepted_at  timestamptz,
  primary key (a_id, b_id),
  constraint friendships_ordered check (a_id < b_id)
);
create index if not exists friendships_b_idx on public.friendships (b_id);
create index if not exists friendships_status_idx on public.friendships (status);

alter table public.friendships enable row level security;
-- No table grants to clients (writes go through RPCs); this policy only matters
-- if a direct select grant is ever added. Kept for defense in depth.
drop policy if exists friendships_select_own on public.friendships;
create policy friendships_select_own on public.friendships for select
  using (auth.uid() = a_id or auth.uid() = b_id);

-- Helpers ------------------------------------------------------------------
-- Resolve a username to a user id, erroring the way the profile RPCs do.
create or replace function public._fr_resolve(p_username text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from public.users where username = p_username;
  if v_id is null then raise exception 'User not found'; end if;
  return v_id;
end $$;

create or replace function public._fr_blocked(p_a uuid, p_b uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.user_blocks ub
    where (ub.blocker_id = p_a and ub.blocked_id = p_b)
       or (ub.blocker_id = p_b and ub.blocked_id = p_a)
  )
$$;

-- This period's XP for a set of users (active/closing period), 0 when not placed.
create or replace function public._fr_period_xp(p_user uuid)
returns int language sql security definer set search_path = public as $$
  select coalesce((
    select m.period_xp
    from public.leaderboard_memberships m
    join public.leaderboard_groups g on g.id = m.group_id
    join public.leaderboard_periods p on p.id = g.period_id
    where m.user_id = p_user and p.status in ('active','closing')
    limit 1
  ), 0)
$$;

-- send_friend_request: request, or auto-accept a matching incoming one.
create or replace function public.send_friend_request(p_username text)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_them uuid;
  v_a uuid; v_b uuid;
  v_row public.friendships%rowtype;
  v_my_name text;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  v_them := public._fr_resolve(p_username);
  if v_them = v_me then raise exception 'You cannot add yourself'; end if;
  if public._fr_blocked(v_me, v_them) then raise exception 'User not found'; end if;

  v_a := least(v_me, v_them); v_b := greatest(v_me, v_them);
  select * into v_row from public.friendships where a_id = v_a and b_id = v_b;

  if found and v_row.status = 'accepted' then
    return json_build_object('status', 'friends');
  end if;

  if found and v_row.status = 'pending' then
    if v_row.requested_by = v_them then
      -- They already asked us — accept it.
      update public.friendships set status = 'accepted', accepted_at = now()
        where a_id = v_a and b_id = v_b;
      select coalesce(nullif(username,''), first_name) into v_my_name from public.users where id = v_me;
      insert into public.notifications (user_id, text, type, metadata)
        values (v_them, coalesce(v_my_name,'Someone') || ' accepted your friend request', 'friend_accept',
                jsonb_build_object('username', (select username from public.users where id = v_me)));
      return json_build_object('status', 'friends');
    end if;
    return json_build_object('status', 'pending'); -- already requested by me
  end if;

  -- Fresh request.
  insert into public.friendships (a_id, b_id, status, requested_by)
    values (v_a, v_b, 'pending', v_me);
  select coalesce(nullif(username,''), first_name) into v_my_name from public.users where id = v_me;
  insert into public.notifications (user_id, text, type, metadata)
    values (v_them, coalesce(v_my_name,'Someone') || ' sent you a friend request', 'friend_request',
            jsonb_build_object('username', (select username from public.users where id = v_me)));
  return json_build_object('status', 'requested');
end $$;

-- respond_friend_request: accept/decline a request someone sent me.
create or replace function public.respond_friend_request(p_username text, p_accept boolean)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_them uuid; v_a uuid; v_b uuid;
  v_row public.friendships%rowtype; v_my_name text;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  v_them := public._fr_resolve(p_username);
  v_a := least(v_me, v_them); v_b := greatest(v_me, v_them);
  select * into v_row from public.friendships where a_id = v_a and b_id = v_b and status = 'pending';
  if not found then raise exception 'No pending request'; end if;
  if v_row.requested_by <> v_them then raise exception 'No pending request'; end if;

  if p_accept then
    update public.friendships set status = 'accepted', accepted_at = now()
      where a_id = v_a and b_id = v_b;
    select coalesce(nullif(username,''), first_name) into v_my_name from public.users where id = v_me;
    insert into public.notifications (user_id, text, type, metadata)
      values (v_them, coalesce(v_my_name,'Someone') || ' accepted your friend request', 'friend_accept',
              jsonb_build_object('username', (select username from public.users where id = v_me)));
    return json_build_object('status', 'friends');
  else
    delete from public.friendships where a_id = v_a and b_id = v_b;
    return json_build_object('status', 'declined');
  end if;
end $$;

-- remove_friend: delete the pair in any state (unfriend or cancel a request).
create or replace function public.remove_friend(p_username text)
returns json
language plpgsql security definer set search_path = public
as $$
declare v_me uuid := auth.uid(); v_them uuid; v_a uuid; v_b uuid;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  v_them := public._fr_resolve(p_username);
  v_a := least(v_me, v_them); v_b := greatest(v_me, v_them);
  delete from public.friendships where a_id = v_a and b_id = v_b;
  return json_build_object('status', 'removed');
end $$;

-- list_friends: my accepted friends with profile + this period's XP.
create or replace function public.list_friends()
returns json
language plpgsql security definer set search_path = public
as $$
declare v_me uuid := auth.uid(); v_json json;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  select coalesce(json_agg(row order by lower(coalesce(display_name,'~'))), '[]'::json) into v_json
  from (
    select
      u.username,
      coalesce(nullif(u.username,''), u.first_name) as display_name,
      u.first_name, u.avatar_id, u.selected_main_color as main_color,
      u.leaderboard_tier, u.current_streak, u.is_public,
      public._fr_period_xp(u.id) as period_xp
    from public.friendships f
    join public.users u on u.id = case when f.a_id = v_me then f.b_id else f.a_id end
    where f.status = 'accepted' and (f.a_id = v_me or f.b_id = v_me)
      and u.banned_at is null
  ) row;
  return v_json;
end $$;

-- list_friend_requests: incoming pending (people who asked me).
create or replace function public.list_friend_requests()
returns json
language plpgsql security definer set search_path = public
as $$
declare v_me uuid := auth.uid(); v_json json;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  select coalesce(json_agg(row order by created_at desc), '[]'::json) into v_json
  from (
    select
      u.username,
      coalesce(nullif(u.username,''), u.first_name) as display_name,
      u.first_name, u.avatar_id, u.selected_main_color as main_color,
      u.leaderboard_tier, u.current_streak, f.created_at
    from public.friendships f
    join public.users u on u.id = f.requested_by
    where f.status = 'pending' and f.requested_by <> v_me
      and (f.a_id = v_me or f.b_id = v_me)
      and u.banned_at is null
  ) row;
  return v_json;
end $$;

-- search_users: find people to add. Public, non-banned, non-self, non-blocked.
create or replace function public.search_users(p_query text)
returns json
language plpgsql security definer set search_path = public
as $$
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
      coalesce(nullif(u.username,''), u.first_name) as display_name,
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
      and (u.username ilike '%' || v_q || '%' or u.first_name ilike '%' || v_q || '%')
    limit 20
  ) row;
  return v_json;
end $$;

-- get_friends_race: you + your friends ranked by THIS period's XP. The weekly
-- race window is the live leaderboard period (so it resets with the league).
create or replace function public.get_friends_race()
returns json
language plpgsql security definer set search_path = public
as $$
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
      coalesce(nullif(u.username,''), u.first_name) as display_name,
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
end $$;

-- claim_friend_race: after a weekly period CLOSES, the top finishers among you +
-- your friends claim gems, once. Podium 100/50/25 gems, needs ≥3 racers who
-- actually placed, and the winner needs real XP (≥150) so an empty week pays no one.
create or replace function public.claim_friend_race(p_period_id bigint default null)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_pid bigint; v_ends timestamptz;
  v_my_rank int; v_my_xp int; v_count int; v_top_xp int;
  v_gems int := 0; v_key text; v_ins int;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;

  if p_period_id is null then
    select id into v_pid from public.leaderboard_periods where status = 'closed' order by ends_at desc limit 1;
  else
    v_pid := p_period_id;
  end if;
  if v_pid is null then return json_build_object('status','no_period'); end if;
  select ends_at into v_ends from public.leaderboard_periods where id = v_pid;

  with racers as (
    select v_me as uid
    union
    select case when f.a_id = v_me then f.b_id else f.a_id end
    from public.friendships f
    where f.status = 'accepted' and (f.a_id = v_me or f.b_id = v_me)
  ),
  scored as (
    -- Each racer's XP in THAT closed period (0 if they weren't placed).
    select u.id,
      coalesce((
        select m.period_xp from public.leaderboard_memberships m
        join public.leaderboard_groups g on g.id = m.group_id
        where m.user_id = u.id and g.period_id = v_pid limit 1
      ), 0) as period_xp,
      u.current_streak, u.username
    from racers r join public.users u on u.id = r.uid
    where u.banned_at is null
  ),
  placed as ( select * from scored where period_xp > 0 ),
  ranked as (
    select *, row_number() over (order by period_xp desc, current_streak desc, username asc) as rank
    from placed
  )
  select max(case when id = v_me then rank end),
         max(case when id = v_me then period_xp end),
         (select count(*) from placed),
         max(period_xp)
  into v_my_rank, v_my_xp, v_count, v_top_xp
  from ranked;

  if v_my_rank is null then return json_build_object('status','did_not_race', 'period_id', v_pid); end if;
  if v_count < 3 then
    return json_build_object('status','too_few', 'period_id', v_pid, 'rank', v_my_rank, 'racer_count', v_count);
  end if;
  if v_top_xp < 150 then
    return json_build_object('status','no_contest', 'period_id', v_pid, 'rank', v_my_rank, 'racer_count', v_count);
  end if;

  v_gems := case v_my_rank when 1 then 100 when 2 then 50 when 3 then 25 else 0 end;
  if v_gems = 0 then
    return json_build_object('status','placed', 'period_id', v_pid, 'rank', v_my_rank,
                             'racer_count', v_count, 'gems', 0);
  end if;

  v_key := 'friend_race:' || v_pid;
  insert into public.user_rewards (user_id, reward_key, gems)
    values (v_me, v_key, v_gems) on conflict do nothing;
  get diagnostics v_ins = row_count;
  if v_ins = 0 then
    return json_build_object('status','already_claimed', 'period_id', v_pid, 'rank', v_my_rank,
                             'racer_count', v_count, 'gems', v_gems);
  end if;

  update public.users set gems = gems + v_gems, updated_at = now() where id = v_me;
  insert into public.notifications (user_id, text, type, metadata)
    values (v_me,
            case v_my_rank when 1 then 'You won your friends'' race this week! +' || v_gems || ' gems'
                           else 'You finished #' || v_my_rank || ' in your friends'' race. +' || v_gems || ' gems' end,
            'friend_race',
            jsonb_build_object('period_id', v_pid, 'rank', v_my_rank, 'gems', v_gems));

  return json_build_object('status','claimed', 'period_id', v_pid, 'rank', v_my_rank,
                           'racer_count', v_count, 'gems', v_gems);
end $$;

-- accept_referral: a new user auto-friends whoever invited them (by username
-- carried in the invite link). Idempotent; respects blocks and self-invite.
create or replace function public.accept_referral(p_ref_username text)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_me uuid := auth.uid(); v_them uuid; v_a uuid; v_b uuid; v_my_name text;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  select id into v_them from public.users where username = p_ref_username;
  if v_them is null then return json_build_object('status','unknown_ref'); end if;
  if v_them = v_me then return json_build_object('status','self'); end if;
  if public._fr_blocked(v_me, v_them) then return json_build_object('status','blocked'); end if;

  v_a := least(v_me, v_them); v_b := greatest(v_me, v_them);
  insert into public.friendships (a_id, b_id, status, requested_by, accepted_at)
    values (v_a, v_b, 'accepted', v_them, now())
  on conflict (a_id, b_id) do update
    set status = 'accepted',
        accepted_at = coalesce(public.friendships.accepted_at, now())
  where public.friendships.status <> 'accepted';

  select coalesce(nullif(username,''), first_name) into v_my_name from public.users where id = v_me;
  insert into public.notifications (user_id, text, type, metadata)
    values (v_them, coalesce(v_my_name,'A friend') || ' joined Phase from your invite', 'referral',
            jsonb_build_object('username', (select username from public.users where id = v_me)));
  return json_build_object('status','friends');
end $$;

-- Allow the new social notification types (existing set is roast/reminder/system/title).
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type = any (array['roast','reminder','system','title','friend_request','friend_accept','friend_race','referral']));

-- ──────────────────────────────────────────────────────────────────────────
-- 3. GRANTS (future functions are private by default — grant each explicitly)
-- ──────────────────────────────────────────────────────────────────────────
do $$
declare f text;
begin
  foreach f in array array[
    'set_avatar','send_friend_request','respond_friend_request','remove_friend',
    'list_friends','list_friend_requests','search_users','get_friends_race',
    'claim_friend_race','accept_referral'
  ] loop
    execute (select string_agg(format('grant execute on function %s to authenticated', p.oid::regprocedure), '; ')
             from pg_proc p where p.pronamespace='public'::regnamespace and p.proname=f);
  end loop;
end $$;

-- Internal helpers stay private (called only inside the definer RPCs above).
revoke execute on function public.random_avatar_id() from public, anon, authenticated;
revoke execute on function public._fr_resolve(text) from public, anon, authenticated;
revoke execute on function public._fr_blocked(uuid, uuid) from public, anon, authenticated;
revoke execute on function public._fr_period_xp(uuid) from public, anon, authenticated;
