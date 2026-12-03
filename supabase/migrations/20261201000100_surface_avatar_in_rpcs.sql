-- Surface avatar_id in get_leaderboard rows and get_public_profile output so the
-- 15 default profile pictures render on league standings and public profiles.
-- Companion to 20261201000000_friends_avatars_and_friend_race.sql.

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
      u.username, u.first_name, u.equipped_icon, u.equipped_title,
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
        'display_name', coalesce(nullif(username,''), first_name),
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

create or replace function public.get_public_profile(p_username text)
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_u public.users%rowtype;
  v_gid bigint; v_tier int; v_gidx int; v_starts timestamptz; v_ends timestamptz;
  v_size int; v_p int; v_d int; v_pd int[]; v_pos int; v_pxp int; v_zone text;
  v_lvl_min int; v_lvl_max int;
  v_global_rank int; v_global_total int;
begin
  select * into v_u from public.users where username = p_username;
  if not found then raise exception 'Profile not found'; end if;
  if not coalesce(v_u.is_public, true) then raise exception 'Profile is private'; end if;

  if auth.uid() is not null and auth.uid() <> v_u.id
     and exists (
       select 1 from public.user_blocks ub
       where (ub.blocker_id = auth.uid() and ub.blocked_id = v_u.id)
          or (ub.blocker_id = v_u.id and ub.blocked_id = auth.uid())
     ) then
    raise exception 'Profile not found';
  end if;

  select g.id, g.tier, g.group_index, p.starts_at, p.ends_at
    into v_gid, v_tier, v_gidx, v_starts, v_ends
  from public.leaderboard_memberships m
  join public.leaderboard_groups g on g.id = m.group_id
  join public.leaderboard_periods p on p.id = g.period_id
  where m.user_id = v_u.id and p.status in ('active','closing')
  limit 1;

  if v_gid is not null then
    select count(*) into v_size from public.leaderboard_memberships where group_id = v_gid;
    select promote_count, demote_count into v_p, v_d
      from public.leaderboard_tier_config where tier = v_tier;
    v_pd := public._lb_pd(v_size, coalesce(v_p,4), coalesce(v_d,4));
    v_p := v_pd[1]; v_d := v_pd[2];

    with last_ev as (
      select user_id, max(created_at) as last_ev
      from public.xp_events where created_at >= v_starts group by user_id
    ), ranked as (
      select m.user_id, m.period_xp,
             row_number() over (order by m.period_xp desc, le.last_ev asc nulls last, m.user_id asc) as rnk
      from public.leaderboard_memberships m
      left join last_ev le on le.user_id = m.user_id
      where m.group_id = v_gid
    )
    select rnk, period_xp into v_pos, v_pxp from ranked where user_id = v_u.id;

    v_zone := case when v_pos <= v_p then 'promotion'
                   when v_pos > v_size - v_d then 'demotion'
                   else 'holding' end;
  end if;

  select rnk, total into v_global_rank, v_global_total from (
    select id, row_number() over (order by total_xp_all_time desc, created_at asc) as rnk,
           count(*) over () as total
    from public.users
    where coalesce(is_public,true) and banned_at is null and not coalesce(shadow_flagged,false)
  ) q where q.id = v_u.id;

  select mn, mx into v_lvl_min, v_lvl_max from (values
    (1,0,100),(2,101,250),(3,251,500),(4,501,900),(5,901,1400),
    (6,1401,2100),(7,2101,3000),(8,3001,4200),(9,4201,6000),(10,6001,8500),
    (11,8501,11500),(12,11501,15500),(13,15501,21000),(14,21001,28000),(15,28001,28000)
  ) as t(lvl,mn,mx) where lvl = greatest(1, least(15, coalesce(v_u.rank,1)));

  return json_build_object(
    'username', v_u.username, 'first_name', v_u.first_name, 'last_name', v_u.last_name,
    'avatar_id', v_u.avatar_id,
    'rank', v_u.rank, 'current_xp', v_u.current_xp, 'total_xp_all_time', v_u.total_xp_all_time,
    'highest_level_reached', v_u.highest_level_reached,
    'level_min_xp', v_lvl_min, 'level_max_xp', v_lvl_max,
    'level_progress_pct', case when coalesce(v_u.rank,1) >= 15 then 100
      else round(100.0 * greatest(0, coalesce(v_u.current_xp,0) - v_lvl_min)
                 / nullif(v_lvl_max - v_lvl_min, 0)) end,
    'current_streak', v_u.current_streak, 'longest_streak_ever', v_u.longest_streak_ever,
    'total_habits_completed', v_u.total_habits_completed, 'member_since', v_u.created_at,
    'selected_main_color', v_u.selected_main_color, 'selected_banner_color', v_u.selected_banner_color,
    'equipped_banner', v_u.equipped_banner, 'equipped_animation', v_u.equipped_animation,
    'equipped_decoration', v_u.equipped_decoration, 'equipped_icon', v_u.equipped_icon,
    'equipped_title', v_u.equipped_title,
    'equipped_title_name',   (select name         from public.shop_items where key = v_u.equipped_title),
    'equipped_title_rarity', (select rarity       from public.shop_items where key = v_u.equipped_title),
    'equipped_title_style',  (select rarity_style from public.shop_items where key = v_u.equipped_title),
    'equipped_title_rarity_tier', (select rarity_tier    from public.shop_items where key = v_u.equipped_title),
    'equipped_title_source',      (select source_system  from public.shop_items where key = v_u.equipped_title),
    'owned_titles', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'key', si.key, 'name', si.name, 'rarity', si.rarity,
        'style', coalesce(si.rarity_style,'starter'), 'box_tier', si.box_tier,
        'rarity_tier', si.rarity_tier, 'source_system', si.source_system,
        'acquired_at', ui.acquired_at, 'acquired_via', ui.acquired_via
      ) order by
        array_position(array['mythic','legendary','epic','rare','common'],
                       coalesce(si.rarity_tier,'common')),
        si.source_system, si.name), '[]'::jsonb)
      from public.user_inventory ui
      join public.shop_items si on si.id = ui.shop_item_id
      where ui.user_id = v_u.id and si.category = 'title' and ui.quantity > 0
        and coalesce(si.is_active, true)),
    'titles_owned_count', (
      select count(*) from public.user_inventory ui
      join public.shop_items si on si.id = ui.shop_item_id
      where ui.user_id = v_u.id and si.category = 'title' and ui.quantity > 0
        and coalesce(si.is_active, true)),
    'leaderboard_tier', v_u.leaderboard_tier,
    'leaderboard_tier_name', (select name from public.leaderboard_tier_config where tier = v_u.leaderboard_tier),
    'current_period_xp', v_pxp,
    'live_standing', case when v_gid is null then null else json_build_object(
        'position', v_pos, 'group_size', v_size, 'zone', v_zone,
        'tier', v_tier,
        'tier_name', (select name from public.leaderboard_tier_config where tier = v_tier),
        'group_index', v_gidx, 'promote_count', v_p, 'demote_count', v_d,
        'ends_at', v_ends) end,
    'global_rank', v_global_rank, 'global_total', v_global_total,
    'period_history', (
      select coalesce(json_agg(h), '[]'::json) from (
        select p.ends_at, tc.name as tier_name, g.tier as tier_num,
               m.final_rank, m.result, m.period_xp
        from public.leaderboard_memberships m
        join public.leaderboard_groups g on g.id = m.group_id
        join public.leaderboard_periods p on p.id = g.period_id
        left join public.leaderboard_tier_config tc on tc.tier = g.tier
        where m.user_id = v_u.id and p.status = 'closed' and m.result is not null
        order by p.ends_at desc limit 10
      ) h)
  );
end; $function$;
