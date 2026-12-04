// FRIENDS — lives inside the League section (a tab beside the leaderboard).
// Three things, top to bottom:
//   1. The weekly RACE — you vs your friends by this week's XP, resets with the
//      league. The leader wears the crown; after a reset the podium pays gems
//      (claimed silently on open, celebrated with a banner).
//   2. ADD friends — a search bar + an Invite button that shares the app link
//      (WhatsApp / native share / copy); whoever joins from your link is added
//      automatically.
//   3. Your friends list + incoming requests.
//
// Everything talks to the friends RPCs (search_users, send_friend_request,
// respond_friend_request, remove_friend, list_friends, list_friend_requests,
// get_friends_race, claim_friend_race). Blocks are enforced server-side.

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../contexts/AuthContext';
import {
  Search, Plus, Check, X, Trophy, Clock, Users, Loader2, Trash2, ChevronRight, Flame, Gem, Crown,
} from '../icons';
import Avatar from '../Avatar';

const LIME = '#D4F36B';
const LIME_INK = '#2B3A06';

// Canonical share URL. On the web this is just the current origin; in the
// native shell window.location.origin isn't a public URL, so fall back to the
// production domain (the app's Vercel deployment).
const WEB_APP_URL = 'https://phaseofficial.vercel.app';
function appOrigin() {
  if (typeof window !== 'undefined') {
    const o = window.location.origin;
    if (o && /^https?:\/\//.test(o) && !/localhost|127\.0\.0\.1|capacitor|^file/.test(o)) return o;
  }
  return WEB_APP_URL;
}

function useCountdown(endsAt) {
  const [label, setLabel] = useState('');
  useEffect(() => {
    if (!endsAt) return;
    const end = new Date(endsAt).getTime();
    const tick = () => {
      const diff = end - Date.now();
      if (diff <= 0) { setLabel('ending soon'); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setLabel(d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`);
    };
    tick();
    const i = setInterval(tick, 60000);
    return () => clearInterval(i);
  }, [endsAt]);
  return label;
}

const MEDALS = { 1: '#FFCF4D', 2: '#C7CBD6', 3: '#C9793F' };

// ── Invite share sheet ──────────────────────────────────────────────────────
function WhatsAppGlyph({ className }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
      <path d="M16 3C9.4 3 4 8.3 4 14.9c0 2.3.7 4.5 1.9 6.4L4 29l7-1.8c1.8 1 3.9 1.5 6 1.5 6.6 0 12-5.3 12-11.9S22.6 3 16 3zm0 21.8c-1.9 0-3.7-.5-5.3-1.5l-.4-.2-4.1 1.1 1.1-4-.3-.4a9.6 9.6 0 01-1.5-5.1c0-5.4 4.5-9.8 9.9-9.8s9.9 4.4 9.9 9.8-4.5 9.9-9.8 9.9zm5.6-7.3c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.1-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.5-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.6l-.9-2.1c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.3 5.1 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.2-.6-.4z" />
    </svg>
  );
}

function InviteSheet({ open, onClose, username }) {
  const url = `${appOrigin()}/?ref=${encodeURIComponent(username || '')}`;
  const msg = `Race me on Phase 🏁 — it turns your habits into a daily streak you can flex. Join with my link and we're friends automatically:`;
  const full = `${msg} ${url}`;
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;

  const whatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(full)}`, '_blank', 'noopener,noreferrer');
  };
  const nativeShare = async () => {
    try { await navigator.share({ title: 'Phase', text: msg, url }); onClose?.(); }
    catch { /* user dismissed */ }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast.success('Invite link copied'); }
    catch { toast.error('Could not copy. Long-press the link to copy it.'); }
  };

  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center p-0 sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
          onClick={onClose} data-testid="invite-sheet">
          <div className="absolute inset-0 bg-black/55" />
          <motion.div className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 pb-8 sm:pb-6"
            style={{ background: 'var(--gm-card)' }}
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-display text-[22px] text-[color:var(--gm-ink)]">Invite a friend</h3>
              <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-[color:var(--gm-muted)] hover:text-[color:var(--gm-ink)]" aria-label="Close"><X className="w-4 h-4" strokeWidth={2.5} /></button>
            </div>
            <p className="text-[14px] text-[color:var(--gm-muted)] mb-4">They join from your link and you're added as friends automatically — then the race is on.</p>

            <button onClick={whatsApp} className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold text-white mb-2.5" style={{ background: '#25D366' }} data-testid="invite-whatsapp">
              <WhatsAppGlyph className="w-6 h-6" /> Share on WhatsApp
            </button>
            {canShare && (
              <button onClick={nativeShare} className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold text-[color:var(--gm-ink)] bg-[color:var(--gm-badge)] mb-2.5" data-testid="invite-native">
                <Users className="w-5 h-5" /> More ways to share
              </button>
            )}
            <button onClick={copy} className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl text-[color:var(--gm-ink)] bg-[color:var(--gm-badge)]" data-testid="invite-copy">
              <span className="truncate text-[14px] text-[color:var(--gm-muted)]">{url}</span>
              <span className="text-[13px] font-bold flex-none">Copy</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

// ── Row for a racer / friend ────────────────────────────────────────────────
function RacerRow({ r, onOpen }) {
  const clickable = !!r.username;
  const medal = MEDALS[r.rank];
  return (
    <button type="button" disabled={!clickable} onClick={() => clickable && onOpen?.(r.username)}
      className={`relative w-full flex items-center gap-3 pl-3 pr-3.5 py-2.5 rounded-[20px] text-left overflow-hidden bg-[color:var(--gm-card)] ${r.is_me ? 'ring-2 ring-[color:var(--gm-ink)]' : ''}`}
      style={{ boxShadow: 'var(--gm-shadow-card)', cursor: clickable ? 'pointer' : 'default' }}
      data-testid={`race-row-${r.rank}`}>
      {medal
        ? <span className="w-7 h-7 rounded-full flex items-center justify-center font-display text-[15px] font-black flex-shrink-0 tabular-nums" style={{ background: medal, color: '#1a1205' }}>{r.rank}</span>
        : <span className="w-7 text-center font-label text-sm font-bold text-[color:var(--gm-muted)] tabular-nums flex-shrink-0">{r.rank}</span>}
      <Avatar avatarId={r.avatar_id} name={r.display_name} size={38} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-[15px] font-sans font-bold text-[color:var(--gm-ink)] truncate">{r.display_name || 'Player'}</p>
          {r.is_me && <span className="text-[11px] font-label font-bold px-1.5 py-0.5 rounded-md flex-shrink-0" style={{ background: LIME, color: LIME_INK }}>YOU</span>}
        </div>
        {r.current_streak > 0 && (
          <p className="text-[12px] text-[color:var(--gm-muted)] mt-0.5 flex items-center gap-1"><Flame className="w-3 h-3" /> {r.current_streak} day streak</p>
        )}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <span className="text-[16px] font-label font-bold text-[color:var(--gm-ink)] tabular-nums">{Number(r.period_xp || 0).toLocaleString()}</span>
        <span className="text-[12px] text-[color:var(--gm-muted)] font-semibold">XP</span>
        {clickable && <ChevronRight className="w-4 h-4 text-[color:var(--gm-muted)]" strokeWidth={2} />}
      </div>
    </button>
  );
}

export default function FriendsView({ user, onOpenProfile }) {
  const { refreshUser } = useAuth();
  const [race, setRace] = useState(null);
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claim, setClaim] = useState(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState({}); // username -> true while an action runs
  const [inviteOpen, setInviteOpen] = useState(false);

  const countdown = useCountdown(race?.ends_at);

  const load = useCallback(async () => {
    try {
      const [raceRes, friendsRes, reqRes] = await Promise.all([
        supabase.rpc('get_friends_race'),
        supabase.rpc('list_friends'),
        supabase.rpc('list_friend_requests'),
      ]);
      if (!raceRes.error) setRace(raceRes.data);
      if (!friendsRes.error) setFriends(friendsRes.data || []);
      if (!reqRes.error) setRequests(reqRes.data || []);
    } catch { /* non-fatal */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Pay out last week's friend race, once. Silent unless something was won.
  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.rpc('claim_friend_race').catch(() => ({ data: null }));
      if (!active || !data) return;
      if (data.status === 'claimed') {
        setClaim(data);
        if (data.gems > 0) refreshUser().catch(() => {});
      }
    })();
    return () => { active = false; };
  }, [refreshUser]);

  // Debounced search.
  const searchSeq = useRef(0);
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setSearching(false); return; }
    setSearching(true);
    const seq = ++searchSeq.current;
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc('search_users', { p_query: q });
      if (seq !== searchSeq.current) return;
      setResults(error ? [] : (data || []));
      setSearching(false);
    }, 320);
    return () => clearTimeout(t);
  }, [query]);

  const setRowBusy = (u, v) => setBusy((b) => ({ ...b, [u]: v }));
  const patchResult = (u, patch) => setResults((rs) => rs.map((r) => (r.username === u ? { ...r, ...patch } : r)));

  const addFriend = async (u) => {
    setRowBusy(u, true);
    try {
      const { data, error } = await supabase.rpc('send_friend_request', { p_username: u });
      if (error) throw error;
      if (data?.status === 'friends') { patchResult(u, { relationship: 'friends' }); toast.success(`You're now friends with @${u}`); load(); }
      else if (data?.status === 'requested') { patchResult(u, { relationship: 'outgoing' }); toast.success(`Friend request sent to @${u}`); }
      else if (data?.status === 'pending') { patchResult(u, { relationship: 'outgoing' }); }
    } catch (e) { toast.error(e?.message || "Couldn't send the request."); }
    finally { setRowBusy(u, false); }
  };

  const respond = async (u, accept) => {
    setRowBusy(u, true);
    try {
      const { error } = await supabase.rpc('respond_friend_request', { p_username: u, p_accept: accept });
      if (error) throw error;
      setRequests((rs) => rs.filter((r) => r.username !== u));
      toast.success(accept ? `You're now friends with @${u}` : 'Request dismissed');
      if (accept) load();
    } catch (e) { toast.error(e?.message || "Couldn't update the request."); }
    finally { setRowBusy(u, false); }
  };

  const removeFriend = async (u) => {
    setRowBusy(u, true);
    try {
      const { error } = await supabase.rpc('remove_friend', { p_username: u });
      if (error) throw error;
      setFriends((fs) => fs.filter((f) => f.username !== u));
      patchResult(u, { relationship: 'none' });
      load();
    } catch (e) { toast.error(e?.message || "Couldn't remove this friend."); }
    finally { setRowBusy(u, false); }
  };

  const raceRows = Array.isArray(race?.rows) ? race.rows : [];
  const racerCount = race?.racer_count ?? raceRows.length;
  const leader = raceRows[0];

  if (loading) {
    return <div className="min-h-[50vh] flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#D4F36B] border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <>
      <InviteSheet open={inviteOpen} onClose={() => setInviteOpen(false)} username={user?.username} />

      {/* Header */}
      <div className="flex items-end justify-between gap-3 mb-4">
        <div>
          <h1 className="font-display text-[32px] leading-none text-[color:var(--gm-ink)]">Friends</h1>
          <p className="text-[14px] text-[color:var(--gm-muted)] mt-1.5">Race your friends every week</p>
        </div>
        <button onClick={() => setInviteOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full font-bold text-[14px] flex-none" style={{ background: LIME, color: LIME_INK }} data-testid="friends-invite">
          <Users className="w-4 h-4" strokeWidth={2.5} /> Invite
        </button>
      </div>

      {/* Race-result banner (only when freshly won/placed) */}
      <AnimatePresence>
        {claim && claim.gems > 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="relative overflow-hidden rounded-3xl px-4 py-3.5 flex items-center gap-3.5 mb-3"
            style={{ background: LIME, color: LIME_INK }} data-testid="race-claim">
            <div className="flex items-center justify-center rounded-2xl flex-none" style={{ width: 44, height: 44, background: 'rgba(42,59,11,0.14)' }}>
              <Trophy className="w-6 h-6" strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-label text-[13px]">Last week's race</p>
              <p className="font-display font-extrabold text-[20px] leading-tight">
                {claim.rank === 1 ? 'You won your friends’ race!' : `You finished #${claim.rank}`}
              </p>
              <p className="text-[14px] leading-snug flex items-center gap-1"><Gem className="w-3.5 h-3.5" /> +{claim.gems} gems added</p>
            </div>
            <button onClick={() => setClaim(null)} className="flex-none text-[color:var(--gm-ink)] opacity-70" aria-label="Dismiss"><X className="w-4 h-4" strokeWidth={2.5} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* THE RACE */}
      <div className="rounded-[28px] bg-[color:var(--gm-card)] p-3" data-testid="friends-race">
        <div className="flex items-center justify-between px-1 pt-1 pb-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[color:var(--gm-ink)]" />
            <h2 className="font-display text-[20px] text-[color:var(--gm-ink)]">This week's race</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[color:var(--gm-badge)] text-[13px] text-[color:var(--gm-muted)]">
            <Clock className="w-3.5 h-3.5" /> <b className="text-[color:var(--gm-ink)] tabular-nums">{countdown || '—'}</b>
          </span>
        </div>

        {racerCount < 2 ? (
          <div className="text-center px-6 py-8" data-testid="race-empty">
            <div className="mx-auto mb-3 w-14 h-14 rounded-full flex items-center justify-center" style={{ background: 'var(--gm-badge)' }}>
              <Users className="w-7 h-7 text-[color:var(--gm-muted)]" />
            </div>
            <p className="font-display text-[18px] text-[color:var(--gm-ink)]">No one to race yet</p>
            <p className="text-[14px] text-[color:var(--gm-muted)] mt-1 mb-4 max-w-xs mx-auto">Add a friend or send an invite — then whoever earns the most XP this week takes the crown.</p>
            <button onClick={() => setInviteOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-bold text-[14px]" style={{ background: LIME, color: LIME_INK }}>
              <Users className="w-4 h-4" /> Invite a friend
            </button>
          </div>
        ) : (
          <>
            {leader && (
              <div className="flex items-center gap-3 px-3 py-3 rounded-2xl mb-2" style={{ background: 'var(--gm-badge)' }}>
                <div className="relative">
                  <Avatar avatarId={leader.avatar_id} name={leader.display_name} size={48} ring={{ width: 3, color: '#FFCF4D' }} />
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center" style={{ background: '#FFCF4D', color: '#4A3500' }} aria-hidden>
                    <Crown className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-label text-[12px] text-[color:var(--gm-muted)]">In the lead</p>
                  <p className="font-display text-[19px] text-[color:var(--gm-ink)] leading-tight truncate">{leader.is_me ? 'You' : leader.display_name}</p>
                </div>
                <div className="text-right flex-none">
                  <p className="font-display text-[22px] text-[color:var(--gm-ink)] tabular-nums leading-none">{Number(leader.period_xp || 0).toLocaleString()}</p>
                  <p className="text-[12px] text-[color:var(--gm-muted)] font-semibold">XP this week</p>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              {raceRows.map((r) => <RacerRow key={r.username || r.rank} r={r} onOpen={onOpenProfile} />)}
            </div>
            <p className="text-[12px] text-[color:var(--gm-muted)] text-center mt-3 px-3">
              Top 3 win gems when the week resets · 100 / 50 / 25 (needs 3+ racers)
            </p>
          </>
        )}
      </div>

      {/* ADD FRIENDS */}
      <div className="mt-6">
        <h2 className="font-display text-[20px] text-[color:var(--gm-ink)] px-1 mb-2.5">Add friends</h2>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[color:var(--gm-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or username"
            className="w-full h-12 pl-12 pr-10 rounded-2xl bg-[color:var(--gm-card)] text-[color:var(--gm-ink)] placeholder:text-[color:var(--gm-muted)] text-[15px] font-medium outline-none"
            style={{ boxShadow: 'var(--gm-shadow-card)' }}
            data-testid="friends-search"
            autoCapitalize="none" autoCorrect="off" spellCheck={false}
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[color:var(--gm-muted)]" aria-label="Clear"><X className="w-4 h-4" /></button>
          )}
        </div>

        {query.trim().length >= 2 && (
          <div className="mt-2 flex flex-col gap-1.5" data-testid="search-results">
            {searching && <div className="flex items-center justify-center py-5"><Loader2 className="w-5 h-5 animate-spin text-[color:var(--gm-muted)]" /></div>}
            {!searching && results.length === 0 && (
              <p className="text-[14px] text-[color:var(--gm-muted)] text-center py-5">No one found for “{query.trim()}”.</p>
            )}
            {!searching && results.map((r) => (
              <div key={r.username} className="flex items-center gap-3 px-3 py-2.5 rounded-[20px] bg-[color:var(--gm-card)]" style={{ boxShadow: 'var(--gm-shadow-card)' }} data-testid={`search-row-${r.username}`}>
                <button onClick={() => onOpenProfile?.(r.username)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                  <Avatar avatarId={r.avatar_id} name={r.display_name} size={38} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-[color:var(--gm-ink)] truncate">{r.display_name}</p>
                    <p className="text-[13px] text-[color:var(--gm-muted)] truncate">@{r.username}</p>
                  </div>
                </button>
                <RelationshipButton r={r} busy={!!busy[r.username]} onAdd={() => addFriend(r.username)} onAccept={() => { respond(r.username, true); patchResult(r.username, { relationship: 'friends' }); }} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* REQUESTS */}
      {requests.length > 0 && (
        <div className="mt-6" data-testid="friend-requests">
          <h2 className="font-display text-[20px] text-[color:var(--gm-ink)] px-1 mb-2.5">Requests <span className="text-[color:var(--gm-muted)]">· {requests.length}</span></h2>
          <div className="flex flex-col gap-1.5">
            {requests.map((r) => (
              <div key={r.username} className="flex items-center gap-3 px-3 py-2.5 rounded-[20px] bg-[color:var(--gm-card)]" style={{ boxShadow: 'var(--gm-shadow-card)' }} data-testid={`request-${r.username}`}>
                <button onClick={() => onOpenProfile?.(r.username)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                  <Avatar avatarId={r.avatar_id} name={r.display_name} size={38} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-[color:var(--gm-ink)] truncate">{r.display_name}</p>
                    <p className="text-[13px] text-[color:var(--gm-muted)] truncate">wants to be friends</p>
                  </div>
                </button>
                <div className="flex items-center gap-1.5 flex-none">
                  <button onClick={() => respond(r.username, true)} disabled={!!busy[r.username]} className="w-9 h-9 rounded-full flex items-center justify-center font-bold disabled:opacity-50" style={{ background: LIME, color: LIME_INK }} aria-label="Accept" data-testid={`accept-${r.username}`}>
                    {busy[r.username] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" strokeWidth={3} />}
                  </button>
                  <button onClick={() => respond(r.username, false)} disabled={!!busy[r.username]} className="w-9 h-9 rounded-full flex items-center justify-center text-[color:var(--gm-muted)] bg-[color:var(--gm-badge)] disabled:opacity-50" aria-label="Decline" data-testid={`decline-${r.username}`}>
                    <X className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* YOUR FRIENDS */}
      <div className="mt-6 pb-4">
        <div className="flex items-center justify-between px-1 mb-2.5">
          <h2 className="font-display text-[20px] text-[color:var(--gm-ink)]">Your friends</h2>
          <span className="text-[13px] font-semibold text-[color:var(--gm-muted)]">{friends.length}</span>
        </div>
        {friends.length === 0 ? (
          <div className="text-center px-6 py-8 rounded-[24px] bg-[color:var(--gm-card)]">
            <p className="text-[14px] text-[color:var(--gm-muted)]">No friends yet. Search above or send an invite to get started.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {friends.map((f) => (
              <div key={f.username} className="group flex items-center gap-3 px-3 py-2.5 rounded-[20px] bg-[color:var(--gm-card)]" style={{ boxShadow: 'var(--gm-shadow-card)' }} data-testid={`friend-${f.username}`}>
                <button onClick={() => onOpenProfile?.(f.username)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                  <Avatar avatarId={f.avatar_id} name={f.display_name} size={40} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-[color:var(--gm-ink)] truncate">{f.display_name}</p>
                    <p className="text-[13px] text-[color:var(--gm-muted)] truncate flex items-center gap-2">
                      {f.current_streak > 0 && <span className="inline-flex items-center gap-0.5"><Flame className="w-3 h-3" /> {f.current_streak}</span>}
                      <span className="tabular-nums">{Number(f.period_xp || 0).toLocaleString()} XP this week</span>
                    </p>
                  </div>
                </button>
                <button onClick={() => removeFriend(f.username)} disabled={!!busy[f.username]} className="w-9 h-9 rounded-full flex items-center justify-center text-[color:var(--gm-muted)] hover:text-[#B91C1C] disabled:opacity-50 flex-none" aria-label={`Remove ${f.display_name}`} data-testid={`remove-${f.username}`}>
                  {busy[f.username] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function RelationshipButton({ r, busy, onAdd, onAccept }) {
  if (r.relationship === 'friends') {
    return <span className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-[13px] font-bold text-[color:var(--gm-muted)] bg-[color:var(--gm-badge)] flex-none"><Check className="w-3.5 h-3.5" /> Friends</span>;
  }
  if (r.relationship === 'outgoing') {
    return <span className="inline-flex items-center px-3 py-2 rounded-full text-[13px] font-bold text-[color:var(--gm-muted)] bg-[color:var(--gm-badge)] flex-none">Requested</span>;
  }
  if (r.relationship === 'incoming') {
    return (
      <button onClick={onAccept} disabled={busy} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-[13px] font-bold flex-none disabled:opacity-50" style={{ background: LIME, color: LIME_INK }}>
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" strokeWidth={3} />} Accept
      </button>
    );
  }
  return (
    <button onClick={onAdd} disabled={busy} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-[13px] font-bold flex-none disabled:opacity-50" style={{ background: 'var(--gm-ink)', color: 'var(--gm-bg)' }} data-testid={`add-${r.username}`}>
      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" strokeWidth={3} />} Add
    </button>
  );
}
