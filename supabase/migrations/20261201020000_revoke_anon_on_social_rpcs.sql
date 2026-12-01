-- SECURITY FIX (2026-12-01): the friends/social RPCs (added 2026-12-01) are
-- SECURITY DEFINER and were left EXECUTE-able by the `anon` role, so they are
-- reachable logged-out via /rest/v1/rpc/<name> with only the public anon key.
-- They identify the caller via auth.uid(), which is NULL for anon, so they don't
-- leak a specific user's data — but anon reach still means the user directory is
-- queryable without an account (scraping/enumeration via search_users) and the
-- API surface is wider than it should be. Lock them to signed-in users, matching
-- the 2026-10-21 hardening model. get_public_profile stays anon on purpose
-- (public profiles must render logged-out); admin_* stay as-is (password-gated).

do $$
declare f text;
begin
  foreach f in array array[
    'accept_referral','claim_friend_race','get_friends_race','list_friend_requests',
    'list_friends','remove_friend','respond_friend_request','search_users',
    'send_friend_request','set_avatar'
  ] loop
    -- Created with the built-in EXECUTE-to-PUBLIC grant (this migration ran
    -- outside the 2026-10-21 default-privilege revoke), so anon inherits execute
    -- via PUBLIC. Revoke from PUBLIC + anon; `authenticated` keeps its own
    -- explicit grant, so the app is unaffected.
    execute (
      select string_agg(
               format('revoke execute on function %s from public, anon', p.oid::regprocedure), '; ')
      from pg_proc p
      where p.pronamespace = 'public'::regnamespace and p.proname = f
    );
  end loop;
end $$;
