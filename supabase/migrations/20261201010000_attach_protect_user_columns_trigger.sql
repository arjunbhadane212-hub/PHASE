-- CRITICAL SECURITY FIX (2026-12-01): attach protect_user_columns() to public.users.
--
-- protect_user_columns() has existed since 2026-10-21 (redefined 2026-11-11) and
-- is meant to block any direct client write to a server-managed column — gems, xp,
-- rank, is_pro, streaks, unlocked_*, equipped_*, leaderboard_tier, timezone, etc.
-- But it was never wired to a trigger. The function sat defined-but-dormant, so
-- with `grant update on public.users to authenticated` + the "update own profile"
-- RLS policy, ANY signed-in client could forge their own economy with one call via
-- the public anon key:
--     supabase.from('users').update({ gems: 1e9, is_pro: true, rank: 15 }).eq('id', myId)
-- i.e. free Pro, infinite gems, max rank, every cosmetic, top of the leaderboard.
--
-- This attaches the guard. Server RPCs (complete_habit, purchase_shop_item, etc.)
-- are SECURITY DEFINER and run as the table owner, not 'authenticated', so they
-- bypass the guard and keep working. Only direct client writes to protected
-- columns are blocked; legitimate client writes (app_mode, onboarding_completed,
-- first_name/last_name, notification_settings, onboarding answers) are untouched.

-- NOTE: the live DB already has this trigger, created out-of-band as
-- `users_protect_columns` and never committed. This migration reconciles source
-- control with production (idempotent: drops either name, recreates the canonical
-- one) so a rebuilt-from-migrations database is NOT left silently unprotected.

drop trigger if exists protect_user_cols on public.users;
drop trigger if exists users_protect_columns on public.users;
create trigger users_protect_columns
  before update on public.users
  for each row execute function public.protect_user_columns();

-- Promote the 2026-10-21 length/size guards from NOT VALID to enforced, so they
-- also cover rows that already exist (they currently only gate new writes).
alter table public.habits validate constraint habits_name_len;
alter table public.habits validate constraint habits_desc_len;
alter table public.users  validate constraint users_name_len;
alter table public.users  validate constraint users_notif_size;
