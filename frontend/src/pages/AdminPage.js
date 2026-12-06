import { useState, useEffect, useCallback } from 'react';
import {
  Users, BarChart3, Gem, Zap, Flame, Search, Edit2, Ban, ShieldCheck,
  Lock, ArrowLeft, Trophy, Flag, MessageSquare, LogOut, Crown, Check, X,
  Clock, TrendingUp, Eye, Trash2, AlertTriangle,
} from '../components/icons';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

// ============================================================================
// Admin dashboard (UI v3). Talks directly to Supabase via password-gated RPCs
// (migrations 20260814000000_admin_dashboard_supabase.sql + the report /
// onboarding-insight functions). The password is sent as the first arg on
// every call; Postgres checks it (bcrypt + 10-attempt lockout) before touching
// any data. This page is intentionally NOT a signed-in Supabase Auth session —
// the password IS the gate.
//
// Styling follows UI v3 (docs/UI_DESIGN_SYSTEM.md): light-by-default via the
// shared --gm-* theme tokens, flat palette blocks for accents (no glow, no
// glass), Bricolage display + Figtree body. The old build hardcoded a dark
// page with near-black (#141416) ink accents that vanished on their own
// background — that's why it looked broken.
// ============================================================================

async function callAdmin(fn, secret, args = {}) {
  const { data, error } = await supabase.rpc(fn, { p_password: secret, ...args });
  if (error) throw error;
  return data;
}

// Shared bits ----------------------------------------------------------------
const CARD = 'rounded-[24px] bg-[var(--gm-card)] border border-[var(--gm-track)]';
const INPUT =
  'w-full rounded-xl bg-[var(--gm-bg)] border border-[var(--gm-track)] px-3 py-2 text-sm ' +
  'text-[var(--gm-ink)] placeholder:text-[var(--gm-muted)] outline-none focus:border-[var(--gm-ink)] transition-colors';
const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ' +
  'bg-[var(--gm-ink)] text-[var(--gm-bg)] hover:opacity-90 disabled:opacity-50 transition-opacity';
const BTN_GHOST =
  'inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold ' +
  'bg-[var(--gm-bg)] border border-[var(--gm-track)] text-[var(--gm-ink)] hover:border-[var(--gm-ink)] transition-colors';

// UI v3 palette blocks (fixed brand colours, same in light + dark).
const BLOCKS = {
  lime:  { bg: '#D4F36B', ink: '#2B3A06' },
  sun:   { bg: '#FFD25E', ink: '#4A3500' },
  coral: { bg: '#FF9F82', ink: '#4D1A0B' },
  sky:   { bg: '#9DD3F7', ink: '#0B2E45' },
  pink:  { bg: '#F6B3CE', ink: '#4B1530' },
};

function Loader() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="w-6 h-6 border-2 border-[var(--gm-ink)] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function initials(u) {
  return `${(u.first_name || u.username || u.email || '?')[0] || ''}${(u.last_name || '')[0] || ''}`.toUpperCase();
}

// ============================================================================
// Gate
// ============================================================================
export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [secret, setSecret] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await callAdmin('admin_authenticate', secret);
      sessionStorage.setItem('admin_secret', secret);
      setAuthed(true);
    } catch (err) {
      toast.error(err.message || 'Invalid admin password');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    localStorage.removeItem('admin_secret'); // legacy plaintext copy
    const saved = sessionStorage.getItem('admin_secret');
    if (saved) {
      callAdmin('admin_authenticate', saved)
        .then(() => { setSecret(saved); setAuthed(true); })
        .catch(() => sessionStorage.removeItem('admin_secret'));
    }
  }, []);

  if (!authed) {
    return (
      <div className="min-h-screen bg-[var(--gm-bg)] text-[var(--gm-ink)] flex items-center justify-center p-4">
        <form onSubmit={handleAuth} className={`w-full max-w-sm p-7 ${CARD}`} data-testid="admin-login">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
            style={{ background: BLOCKS.lime.bg, color: BLOCKS.lime.ink }}
          >
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-display mb-1">Admin</h1>
          <p className="text-sm text-[var(--gm-muted)] mb-6">Enter the admin password to continue.</p>
          <input
            type="password"
            autoFocus
            placeholder="Admin password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            className={`${INPUT} mb-4`}
            data-testid="admin-secret-input"
          />
          <button type="submit" disabled={loading || !secret} className={`${BTN_PRIMARY} w-full`} data-testid="admin-login-btn">
            {loading ? 'Verifying…' : 'Unlock dashboard'}
          </button>
        </form>
      </div>
    );
  }

  return <AdminDashboard secret={secret} />;
}

// ============================================================================
// Shell
// ============================================================================
function AdminDashboard({ secret }) {
  const [tab, setTab] = useState('overview');

  const TABS = [
    { id: 'overview', icon: BarChart3, label: 'Overview' },
    { id: 'users', icon: Users, label: 'Users' },
    { id: 'reports', icon: Flag, label: 'Reports' },
    { id: 'insights', icon: TrendingUp, label: 'Insights' },
  ];

  const logout = () => {
    sessionStorage.removeItem('admin_secret');
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[var(--gm-bg)] text-[var(--gm-ink)]" data-testid="admin-dashboard">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-[var(--gm-bg)]/90 backdrop-blur border-b border-[var(--gm-track)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/dashboard" className="text-[var(--gm-muted)] hover:text-[var(--gm-ink)] text-sm flex items-center gap-1 shrink-0">
              <ArrowLeft className="w-4 h-4" /> <span className="hidden sm:inline">Back</span>
            </Link>
            <h1 className="text-lg sm:text-xl font-display truncate">Admin</h1>
          </div>
          <button onClick={logout} className="text-[var(--gm-muted)] hover:text-[#B91C1C] text-sm flex items-center gap-1.5 shrink-0">
            <LogOut className="w-4 h-4" /> <span className="hidden sm:inline">Lock</span>
          </button>
        </div>
        {/* Tabs */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-3 flex gap-1.5 overflow-x-auto no-scrollbar">
          {TABS.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-[var(--gm-ink)] text-[var(--gm-bg)]'
                  : 'text-[var(--gm-muted)] hover:text-[var(--gm-ink)] bg-[var(--gm-card)] border border-[var(--gm-track)]'
              }`}
              data-testid={`admin-tab-${id}`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {tab === 'overview' && <OverviewTab secret={secret} />}
        {tab === 'users' && <UsersTab secret={secret} />}
        {tab === 'reports' && <ReportsTab secret={secret} />}
        {tab === 'insights' && <InsightsTab secret={secret} />}
      </div>
    </div>
  );
}

// ============================================================================
// Overview
// ============================================================================
function OverviewTab({ secret }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    callAdmin('admin_stats', secret)
      .then(setStats)
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setLoading(false));
  }, [secret]);

  if (loading) return <Loader />;
  if (!stats) return <p className="text-[var(--gm-muted)]">Failed to load.</p>;

  const cards = [
    { block: 'lime',  icon: Users,     value: stats.total_users,       label: 'Total users' },
    { block: 'sun',   icon: Zap,       value: stats.active_today,      label: 'Active today' },
    { block: 'sky',   icon: BarChart3, value: stats.total_habits,      label: 'Total habits' },
    { block: 'coral', icon: Check,     value: stats.total_completions, label: 'Completions' },
    { block: 'pink',  icon: Ban,       value: stats.banned_users,      label: 'Banned' },
  ];

  return (
    <div data-testid="admin-overview" className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {cards.map((c) => <StatBlock key={c.label} {...c} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Leaderboard title="Top XP"      icon={<Zap className="w-4 h-4" />}   data={stats.top_xp}      valueKey="total_xp_all_time" suffix="XP" />
        <Leaderboard title="Top streaks" icon={<Flame className="w-4 h-4" />} data={stats.top_streaks} valueKey="longest_streak_ever" suffix="d" />
        <Leaderboard title="Top gems"    icon={<Gem className="w-4 h-4" />}   data={stats.top_gems}    valueKey="gems" />
      </div>
    </div>
  );
}

function StatBlock({ block, icon: Icon, value, label }) {
  const b = BLOCKS[block];
  return (
    <div className="rounded-[22px] p-4" style={{ background: b.bg, color: b.ink }}>
      <Icon className="w-5 h-5 mb-6" />
      <p className="text-3xl font-display leading-none">{(value ?? 0).toLocaleString?.() ?? value}</p>
      <p className="text-xs font-semibold mt-1.5 opacity-80">{label}</p>
    </div>
  );
}

function Leaderboard({ title, data, valueKey, icon, suffix }) {
  return (
    <div className={`${CARD} p-4`}>
      <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5">{icon} {title}</h3>
      <div className="space-y-1">
        {(!data || data.length === 0) && <p className="text-xs text-[var(--gm-muted)] py-3">No data.</p>}
        {data?.map((u, i) => (
          <div key={i} className="flex items-center justify-between text-sm py-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[var(--gm-muted)] w-5 text-xs font-bold">{i + 1}</span>
              <span className="truncate">{u.username || u.email}</span>
            </div>
            <span className="font-bold tabular-nums shrink-0">
              {(u[valueKey] ?? 0).toLocaleString()}{suffix ? ` ${suffix}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Users
// ============================================================================
function UsersTab({ secret }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editUser, setEditUser] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [deleteUser, setDeleteUser] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const fetchUsers = useCallback(async (q = '') => {
    setLoading(true);
    try {
      const data = await callAdmin('admin_list_users', secret, { p_query: q });
      setUsers(data || []);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  }, [secret]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleSearch = (e) => { e.preventDefault(); fetchUsers(search); };

  const handleQuickGrant = async (user, amount) => {
    if (!amount) return;
    setBusyId(user.id);
    try {
      const result = await callAdmin('admin_grant_gems', secret, { p_user_id: user.id, p_amount: amount });
      toast.success(`${amount > 0 ? 'Granted' : 'Removed'} ${Math.abs(amount)} gems — ${user.username || user.email} now has ${result.gems}`);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, gems: result.gems } : u)));
    } catch (err) { toast.error(err.message || 'Grant failed'); }
    finally { setBusyId(null); }
  };

  const handleToggleBan = async (user) => {
    const banning = !user.banned_at;
    if (!window.confirm(banning
      ? `Ban ${user.email}? They will be signed out and unable to log back in.`
      : `Unban ${user.email}? They will be able to log in again.`)) return;
    setBusyId(user.id);
    try {
      await callAdmin('admin_ban_user', secret, { p_user_id: user.id, p_banned: banning });
      toast.success(banning ? `Banned ${user.email}` : `Unbanned ${user.email}`);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, banned_at: banning ? new Date().toISOString() : null } : u)));
    } catch (err) { toast.error(err.message || 'Ban failed'); }
    finally { setBusyId(null); }
  };

  return (
    <div data-testid="admin-users">
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--gm-muted)]" />
          <input
            placeholder="Search email, username, name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${INPUT} pl-9`}
            data-testid="admin-search"
          />
        </div>
        <button type="submit" className={BTN_PRIMARY}>Search</button>
      </form>

      {loading ? <Loader /> : (
        <div className="space-y-2">
          {users.length === 0 && <p className="text-sm text-[var(--gm-muted)] text-center py-10">No users found.</p>}
          {users.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              busy={busyId === u.id}
              onEdit={() => setEditUser(u)}
              onDetail={() => setDetailId(u.id)}
              onQuickGrant={(amount) => handleQuickGrant(u, amount)}
              onToggleBan={() => handleToggleBan(u)}
              onDelete={() => setDeleteUser(u)}
            />
          ))}
        </div>
      )}

      {editUser && (
        <EditUserModal
          user={editUser}
          secret={secret}
          onClose={() => setEditUser(null)}
          onSaved={() => { setEditUser(null); fetchUsers(search); }}
        />
      )}
      {detailId && (
        <UserDetailModal
          userId={detailId}
          secret={secret}
          onClose={() => setDetailId(null)}
        />
      )}
      {deleteUser && (
        <DeleteUserModal
          user={deleteUser}
          secret={secret}
          onClose={() => setDeleteUser(null)}
          onDeleted={(id) => { setDeleteUser(null); setUsers((prev) => prev.filter((u) => u.id !== id)); }}
        />
      )}
    </div>
  );
}

// Permanent, irreversible full wipe. Requires typing the username to confirm.
function DeleteUserModal({ user, secret, onClose, onDeleted }) {
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const target = user.username || user.email || '';
  const match = confirm.trim().toLowerCase() === String(target).toLowerCase();

  const handleDelete = async () => {
    if (!match) return;
    setBusy(true);
    try {
      await callAdmin('admin_delete_user', secret, { p_user_id: user.id });
      toast.success(`Removed ${user.email} from everything`);
      onDeleted(user.id);
    } catch (e) { toast.error(e.message || 'Delete failed'); setBusy(false); }
  };

  return (
    <ModalShell onClose={onClose} testid="delete-user-modal">
      <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-4 bg-[#B91C1C]/12 text-[#B91C1C]">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <h2 className="text-lg font-display mb-1">Remove {user.first_name} {user.last_name}?</h2>
      <p className="text-sm text-[var(--gm-muted)] mb-4">
        This permanently deletes <b className="text-[var(--gm-ink)]">{user.email}</b> and everything tied to the
        account — habits, streaks, inventory, friends, league &amp; friends-race standings, reports and their login.
        They disappear everywhere. <b className="text-[#B91C1C]">This cannot be undone.</b>
      </p>
      <label className="text-xs text-[var(--gm-muted)] mb-1 block">Type <b className="text-[var(--gm-ink)]">{target}</b> to confirm</label>
      <input
        autoFocus
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder={target}
        className={`${INPUT} mb-4`}
        data-testid="delete-confirm-input"
      />
      <div className="flex gap-2">
        <button
          onClick={handleDelete}
          disabled={!match || busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold flex-1 text-white bg-[#B91C1C] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          data-testid="delete-confirm-btn"
        >
          <Trash2 className="w-4 h-4" /> {busy ? 'Removing…' : 'Remove permanently'}
        </button>
        <button onClick={onClose} className={BTN_GHOST}>Cancel</button>
      </div>
    </ModalShell>
  );
}

function Pill({ children, tone = 'track' }) {
  const styles = {
    pro: { background: BLOCKS.sun.bg, color: BLOCKS.sun.ink },
    banned: { background: '#B91C1C', color: '#fff' },
    track: { background: 'var(--gm-bg)', color: 'var(--gm-muted)' },
  }[tone];
  return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold" style={styles}>{children}</span>;
}

function UserRow({ user, busy, onEdit, onDetail, onQuickGrant, onToggleBan, onDelete }) {
  const [grantAmount, setGrantAmount] = useState('50');
  const banned = !!user.banned_at;

  return (
    <div className={`p-3 ${CARD} flex flex-wrap items-center gap-3 ${banned ? 'border-[#B91C1C]/50' : ''}`} data-testid={`user-row-${user.email}`}>
      <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-display shrink-0" style={{ background: BLOCKS.sky.bg, color: BLOCKS.sky.ink }}>
        {initials(user)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate flex items-center gap-2">
          {user.first_name} {user.last_name}
          {banned && <Pill tone="banned">BANNED</Pill>}
          {user.is_pro && <Pill tone="pro">PRO</Pill>}
        </p>
        <p className="text-xs text-[var(--gm-muted)] truncate">{user.email} · @{user.username}</p>
      </div>
      <div className="hidden md:flex items-center gap-3 text-xs text-[var(--gm-muted)]">
        <span className="flex items-center gap-1"><Trophy className="w-3.5 h-3.5" /> R{user.rank}</span>
        <span className="flex items-center gap-1"><Gem className="w-3.5 h-3.5" /> {(user.gems ?? 0).toLocaleString()}</span>
        <span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> {user.current_streak ?? 0}d</span>
      </div>

      {/* Quick gem grant */}
      <div className="flex items-center gap-1.5">
        <input
          type="number"
          value={grantAmount}
          onChange={(e) => setGrantAmount(e.target.value)}
          className="w-16 rounded-lg bg-[var(--gm-bg)] border border-[var(--gm-track)] px-2 py-1.5 text-xs text-[var(--gm-ink)] outline-none focus:border-[var(--gm-ink)]"
          data-testid={`grant-amount-${user.email}`}
        />
        <button
          disabled={busy}
          onClick={() => onQuickGrant(Number(grantAmount) || 0)}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
          style={{ background: BLOCKS.lime.bg, color: BLOCKS.lime.ink }}
          data-testid={`grant-gems-${user.email}`}
        >
          <Gem className="w-3.5 h-3.5" /> Give
        </button>
      </div>

      <div className="flex gap-1">
        <button onClick={onDetail} className="p-2 rounded-lg text-[var(--gm-muted)] hover:text-[var(--gm-ink)] hover:bg-[var(--gm-bg)]" title="View detail" data-testid={`detail-${user.email}`}>
          <Eye className="w-4 h-4" />
        </button>
        <button onClick={onEdit} className="p-2 rounded-lg text-[var(--gm-muted)] hover:text-[var(--gm-ink)] hover:bg-[var(--gm-bg)]" title="Edit" data-testid={`edit-${user.email}`}>
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={onToggleBan}
          disabled={busy}
          className={`p-2 rounded-lg hover:bg-[var(--gm-bg)] disabled:opacity-50 ${banned ? 'text-emerald-600' : 'text-[var(--gm-muted)] hover:text-[#B91C1C]'}`}
          title={banned ? 'Unban user' : 'Ban user'}
          data-testid={`ban-${user.email}`}
        >
          {banned ? <ShieldCheck className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
        </button>
        <button
          onClick={onDelete}
          disabled={busy}
          className="p-2 rounded-lg text-[var(--gm-muted)] hover:text-[#B91C1C] hover:bg-[#B91C1C]/10 disabled:opacity-50"
          title="Remove permanently"
          data-testid={`delete-${user.email}`}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ModalShell({ children, onClose, testid, wide }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={`${CARD} p-5 w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[85vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
        data-testid={testid}
      >
        {children}
      </div>
    </div>
  );
}

function EditUserModal({ user, secret, onClose, onSaved }) {
  const [form, setForm] = useState({
    gems: user.gems ?? 0,
    xp: user.xp ?? 0,
    current_xp: user.current_xp ?? 0,
    rank: user.rank ?? 1,
    current_streak: user.current_streak ?? 0,
    longest_streak_ever: user.longest_streak_ever ?? 0,
    total_habits_completed: user.total_habits_completed ?? 0,
    is_pro: !!user.is_pro,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const fields = { ...form };
      ['gems', 'xp', 'current_xp', 'rank', 'current_streak', 'longest_streak_ever', 'total_habits_completed']
        .forEach((k) => { fields[k] = Number(fields[k]); });
      await callAdmin('admin_update_user', secret, { p_user_id: user.id, p_fields: fields });
      toast.success('User updated');
      onSaved();
    } catch (e) { toast.error(e.message || 'Update failed'); }
    finally { setSaving(false); }
  };

  const FIELDS = [
    { key: 'gems', label: 'Gems' },
    { key: 'xp', label: 'XP (level)' },
    { key: 'current_xp', label: 'Current XP' },
    { key: 'rank', label: 'Rank (1–15)' },
    { key: 'current_streak', label: 'Streak' },
    { key: 'longest_streak_ever', label: 'Best streak' },
    { key: 'total_habits_completed', label: 'Habits done' },
  ];

  return (
    <ModalShell onClose={onClose} testid="edit-user-modal">
      <h2 className="text-lg font-display">{user.first_name} {user.last_name}</h2>
      <p className="text-xs text-[var(--gm-muted)] mb-5">{user.email}</p>

      <div className="grid grid-cols-2 gap-3 mb-4">
        {FIELDS.map(({ key, label }) => (
          <div key={key}>
            <label className="text-xs text-[var(--gm-muted)] mb-1 block">{label}</label>
            <input
              type="number"
              value={form[key]}
              onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
              className={INPUT}
            />
          </div>
        ))}
      </div>

      <div className="mb-5 flex items-center justify-between rounded-xl bg-[var(--gm-bg)] border border-[var(--gm-track)] px-3 py-2.5">
        <label className="text-sm font-semibold">Pro subscriber</label>
        <button
          onClick={() => setForm((prev) => ({ ...prev, is_pro: !prev.is_pro }))}
          className="w-11 h-6 rounded-full transition-colors relative"
          style={{ background: form.is_pro ? BLOCKS.lime.bg : 'var(--gm-track)' }}
        >
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${form.is_pro ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      </div>

      <div className="flex gap-2">
        <button onClick={handleSave} disabled={saving} className={`${BTN_PRIMARY} flex-1`}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        <button onClick={onClose} className={BTN_GHOST}>Cancel</button>
      </div>
    </ModalShell>
  );
}

function UserDetailModal({ userId, secret, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    callAdmin('admin_get_user_detail', secret, { p_user_id: userId })
      .then(setData)
      .catch((e) => { toast.error(e.message || 'Failed to load'); onClose(); })
      .finally(() => setLoading(false));
  }, [userId, secret, onClose]);

  const fmt = (d) => (d ? new Date(d).toLocaleString() : '—');

  return (
    <ModalShell onClose={onClose} testid="user-detail-modal" wide>
      {loading || !data ? <Loader /> : (
        <>
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-lg font-display">{data.profile.full_name}</h2>
              <p className="text-xs text-[var(--gm-muted)]">{data.profile.email} · @{data.profile.username}</p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg text-[var(--gm-muted)] hover:text-[var(--gm-ink)]"><X className="w-4 h-4" /></button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
            <MiniStat label="Gems" value={data.profile.gems} />
            <MiniStat label="Rank" value={data.profile.rank} />
            <MiniStat label="Streak" value={`${data.profile.current_streak}d`} />
            <MiniStat label="Best" value={`${data.profile.longest_streak_ever}d`} />
            <MiniStat label="Total XP" value={data.profile.total_xp_all_time} />
            <MiniStat label="Shields" value={data.profile.streak_shields} />
            <MiniStat label="Revives" value={data.profile.streak_revives} />
            <MiniStat label="Mode" value={data.profile.app_mode} />
          </div>

          {/* Account / security */}
          <div className={`${CARD} p-3 mb-4 text-sm`}>
            <h3 className="font-bold mb-2 flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Account</h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              <Row k="Provider" v={data.security?.provider || 'email'} />
              <Row k="Email confirmed" v={data.security?.email_confirmed_at ? 'yes' : 'no'} />
              <Row k="Last sign-in" v={fmt(data.security?.last_sign_in_at)} />
              <Row k="Joined" v={fmt(data.profile.created_at)} />
              <Row k="Pro" v={data.profile.is_pro ? 'yes' : 'no'} />
              <Row k="Banned" v={data.security?.is_banned ? 'YES' : 'no'} danger={data.security?.is_banned} />
            </dl>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FeedList title="Recent completions" icon={<Check className="w-4 h-4" />} items={data.habit_completions} empty="No completions."
              render={(c) => (
                <>
                  <span className="truncate">{c.habit_name}</span>
                  <span className="text-[var(--gm-muted)] shrink-0 text-xs">{c.difficulty} · {fmt(c.completed_at).split(',')[0]}</span>
                </>
              )}
            />
            <FeedList title="Recent XP events" icon={<Zap className="w-4 h-4" />} items={data.xp_events} empty="No XP events."
              render={(x) => (
                <>
                  <span className="truncate">{x.source}</span>
                  <span className="font-bold shrink-0">{x.amount > 0 ? '+' : ''}{x.amount}</span>
                </>
              )}
            />
          </div>
        </>
      )}
    </ModalShell>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-xl bg-[var(--gm-bg)] border border-[var(--gm-track)] px-3 py-2">
      <p className="text-base font-display leading-none">{(value ?? 0).toLocaleString?.() ?? value ?? '—'}</p>
      <p className="text-[11px] text-[var(--gm-muted)] mt-1">{label}</p>
    </div>
  );
}

function Row({ k, v, danger }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-[var(--gm-muted)]">{k}</dt>
      <dd className={`font-semibold text-right ${danger ? 'text-[#B91C1C]' : ''}`}>{v}</dd>
    </div>
  );
}

function FeedList({ title, icon, items, render, empty }) {
  return (
    <div className={`${CARD} p-3`}>
      <h3 className="font-bold mb-2 flex items-center gap-1.5 text-sm">{icon} {title}</h3>
      <div className="space-y-1 max-h-48 overflow-y-auto">
        {(!items || items.length === 0) && <p className="text-xs text-[var(--gm-muted)] py-2">{empty}</p>}
        {items?.map((it, i) => (
          <div key={it.id || i} className="flex items-center justify-between gap-2 text-sm py-0.5">{render(it)}</div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Reports (moderation queue)
// ============================================================================
function ReportsTab({ secret }) {
  const [status, setStatus] = useState('open');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const fetchReports = useCallback(async (s) => {
    setLoading(true);
    try {
      const data = await callAdmin('admin_list_reports', secret, { p_status: s });
      setReports(data || []);
    } catch (e) { toast.error(e.message || 'Failed to load reports'); }
    finally { setLoading(false); }
  }, [secret]);

  useEffect(() => { fetchReports(status); }, [fetchReports, status]);

  const resolve = async (report, newStatus) => {
    let note = report.admin_note || undefined;
    if (newStatus !== 'open') {
      const entered = window.prompt(`Note for this report (optional):`, report.admin_note || '');
      if (entered === null) return; // cancelled
      note = entered || undefined;
    }
    setBusyId(report.id);
    try {
      await callAdmin('admin_resolve_report', secret, { p_report_id: report.id, p_status: newStatus, p_note: note });
      toast.success(`Report marked ${newStatus}`);
      fetchReports(status);
    } catch (e) { toast.error(e.message || 'Failed'); }
    finally { setBusyId(null); }
  };

  const banReported = async (report) => {
    if (!window.confirm(`Ban ${report.reported_email}? They'll be signed out and unable to log back in.`)) return;
    setBusyId(report.id);
    try {
      await callAdmin('admin_ban_user', secret, { p_user_id: report.reported_user_id, p_banned: true });
      toast.success(`Banned ${report.reported_email}`);
      fetchReports(status);
    } catch (e) { toast.error(e.message || 'Ban failed'); }
    finally { setBusyId(null); }
  };

  const FILTERS = [
    { id: 'open', label: 'Open' },
    { id: 'actioned', label: 'Actioned' },
    { id: 'dismissed', label: 'Dismissed' },
    { id: 'all', label: 'All' },
  ];

  return (
    <div data-testid="admin-reports">
      <div className="flex gap-1.5 mb-4 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setStatus(f.id)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-semibold transition-colors ${
              status === f.id ? 'bg-[var(--gm-ink)] text-[var(--gm-bg)]' : 'bg-[var(--gm-card)] border border-[var(--gm-track)] text-[var(--gm-muted)] hover:text-[var(--gm-ink)]'
            }`}
          >{f.label}</button>
        ))}
      </div>

      {loading ? <Loader /> : (
        <div className="space-y-3">
          {reports.length === 0 && <p className="text-sm text-[var(--gm-muted)] text-center py-10">No {status === 'all' ? '' : status} reports.</p>}
          {reports.map((r) => (
            <ReportCard key={r.id} report={r} busy={busyId === r.id} onResolve={resolve} onBan={banReported} />
          ))}
        </div>
      )}
    </div>
  );
}

function ReportCard({ report: r, busy, onResolve, onBan }) {
  const tone = { open: BLOCKS.sun, actioned: BLOCKS.coral, dismissed: BLOCKS.sky }[r.status] || BLOCKS.sky;
  const reportedBanned = !!r.reported_banned_at;
  return (
    <div className={`${CARD} p-4`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold flex items-center gap-1.5">
              <Flag className="w-4 h-4" /> {r.reason || 'Report'}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold capitalize" style={{ background: tone.bg, color: tone.ink }}>{r.status}</span>
            {reportedBanned && <Pill tone="banned">reported user banned</Pill>}
          </div>
          <p className="text-xs text-[var(--gm-muted)] mt-1">{r.created_at ? new Date(r.created_at).toLocaleString() : ''}</p>
        </div>
      </div>

      {r.details && <p className="text-sm bg-[var(--gm-bg)] border border-[var(--gm-track)] rounded-xl p-3 mb-3 whitespace-pre-wrap">{r.details}</p>}

      <div className="grid grid-cols-2 gap-3 text-sm mb-3">
        <div>
          <p className="text-[11px] text-[var(--gm-muted)] font-bold uppercase tracking-wide mb-0.5">Reported</p>
          <p className="font-semibold truncate">{r.reported_first_name} {r.reported_last_name}</p>
          <p className="text-xs text-[var(--gm-muted)] truncate">{r.reported_email} · @{r.reported_username}</p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--gm-muted)] font-bold uppercase tracking-wide mb-0.5">Reporter</p>
          <p className="font-semibold truncate">{r.reporter_username ? `@${r.reporter_username}` : '—'}</p>
          <p className="text-xs text-[var(--gm-muted)] truncate">{r.reporter_email || 'anonymous'}</p>
        </div>
      </div>

      {r.admin_note && <p className="text-xs text-[var(--gm-muted)] mb-3 flex items-start gap-1.5"><MessageSquare className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {r.admin_note}</p>}

      <div className="flex flex-wrap gap-2">
        {r.status !== 'actioned' && (
          <button disabled={busy} onClick={() => onResolve(r, 'actioned')} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold disabled:opacity-50" style={{ background: BLOCKS.coral.bg, color: BLOCKS.coral.ink }}>
            <Check className="w-4 h-4" /> Mark actioned
          </button>
        )}
        {r.status !== 'dismissed' && (
          <button disabled={busy} onClick={() => onResolve(r, 'dismissed')} className={BTN_GHOST}>
            <X className="w-4 h-4" /> Dismiss
          </button>
        )}
        {r.status !== 'open' && (
          <button disabled={busy} onClick={() => onResolve(r, 'open')} className={BTN_GHOST}>Reopen</button>
        )}
        {!reportedBanned && (
          <button disabled={busy} onClick={() => onBan(r)} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold text-white bg-[#B91C1C] hover:opacity-90 disabled:opacity-50 ml-auto">
            <Ban className="w-4 h-4" /> Ban reported user
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Onboarding insights
// ============================================================================
function InsightsTab({ secret }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    callAdmin('admin_onboarding_insights', secret)
      .then(setData)
      .catch((e) => toast.error(e.message || 'Failed to load insights'))
      .finally(() => setLoading(false));
  }, [secret]);

  if (loading) return <Loader />;
  if (!data) return <p className="text-[var(--gm-muted)]">Failed to load.</p>;

  const completionRate = data.started ? Math.round((data.completed / data.started) * 100) : 0;

  // Group single-choice answers by question.
  const singleByQ = {};
  (data.single || []).forEach((s) => { (singleByQ[s.question] ||= []).push(s); });
  const multiByQ = {};
  (data.multi || []).forEach((m) => { (multiByQ[m.question] ||= []).push(m); });

  const QLABELS = {
    goal: 'Primary goal', consistency: 'Current consistency', current_tool: 'Current tool',
    paid_before: 'Paid for an app before', price: 'Willing to pay', app_mode: 'Preferred mode',
    quit_reasons: 'Why they quit apps', pro_features: 'Most-wanted Pro features',
  };

  return (
    <div data-testid="admin-insights" className="space-y-6">
      {/* Funnel */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatBlock block="sky"  icon={Users} value={data.started} label="Survey started" />
        <StatBlock block="lime" icon={Check} value={data.completed} label="Completed" />
        <StatBlock block="sun"  icon={TrendingUp} value={`${completionRate}%`} label="Completion rate" />
      </div>

      {Object.keys(data.drop_off_by_step || {}).length > 0 && (
        <div className={`${CARD} p-4`}>
          <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5"><Clock className="w-4 h-4" /> Drop-off by step</h3>
          <BarRows rows={Object.entries(data.drop_off_by_step).map(([k, v]) => ({ label: `Step ${k}`, n: v }))} />
        </div>
      )}

      {/* Single-choice questions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {Object.entries(singleByQ).map(([q, rows]) => (
          <div key={q} className={`${CARD} p-4`}>
            <h3 className="text-sm font-bold mb-3">{QLABELS[q] || q}</h3>
            <BarRows rows={rows.map((r) => ({ label: r.answer, n: r.n })).sort((a, b) => b.n - a.n)} />
          </div>
        ))}
        {Object.entries(multiByQ).map(([q, rows]) => (
          <div key={q} className={`${CARD} p-4`}>
            <h3 className="text-sm font-bold mb-3">{QLABELS[q] || q}</h3>
            <BarRows rows={rows.map((r) => ({ label: r.answer, n: r.n })).sort((a, b) => b.n - a.n)} block="pink" />
          </div>
        ))}
      </div>

      {/* Feature → willingness to pay */}
      {data.feature_pay?.length > 0 && (
        <div className={`${CARD} p-4`}>
          <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5"><Crown className="w-4 h-4" /> Pro features vs. willingness to pay</h3>
          <div className="space-y-2">
            {data.feature_pay.map((f, i) => (
              <div key={i} className="flex items-center justify-between text-sm gap-3">
                <span className="truncate">{f.feature}</span>
                <span className="text-xs text-[var(--gm-muted)] shrink-0">
                  picked <b className="text-[var(--gm-ink)]">{f.picked}</b> · would pay <b className="text-[var(--gm-ink)]">{f.would_pay}</b> · ≥$4.99 <b className="text-[var(--gm-ink)]">{f.would_pay_4_99_plus}</b>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Wishes */}
      {data.wishes?.length > 0 && (
        <div className={`${CARD} p-4`}>
          <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5"><MessageSquare className="w-4 h-4" /> What users wish the app did ({data.wishes.length})</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {data.wishes.map((w, i) => (
              <div key={i} className="text-sm bg-[var(--gm-bg)] border border-[var(--gm-track)] rounded-xl p-3">
                <p className="whitespace-pre-wrap">{w.wish}</p>
                <p className="text-[11px] text-[var(--gm-muted)] mt-1">{w.email} · {w.completed_at ? new Date(w.completed_at).toLocaleDateString() : ''}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function BarRows({ rows, block = 'lime' }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  const b = BLOCKS[block];
  return (
    <div className="space-y-2">
      {rows.length === 0 && <p className="text-xs text-[var(--gm-muted)]">No responses.</p>}
      {rows.map((r, i) => (
        <div key={i}>
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="truncate capitalize">{String(r.label).replace(/_/g, ' ')}</span>
            <span className="font-bold tabular-nums shrink-0 ml-2">{r.n}</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--gm-track)] overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${(r.n / max) * 100}%`, background: b.bg }} />
          </div>
        </div>
      ))}
    </div>
  );
}
