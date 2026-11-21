import { motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../contexts/AuthContext';
import { soundEngine } from '../../utils/SoundEngine';
import { GemIcon, Check } from '../icons';
import { GameArt } from '../art';

// Daily quests — three a day, progress computed by the server from real
// completions (get_daily_quests), claimed for gems (claim_daily_quest).
// Replaces the hard-coded placeholder cards that used to sit here.
// Each quest gets its own full-colour object from the Phase art set.
const ART = { q_first: 'bolt', q_three: 'level', q_perfect: 'sparkle', q_hard: 'shield', q_morning: 'sun', q_xp: 'xp', q_focus: 'clock' };

function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function DailyQuests({ refreshKey = 0 }) {
  const { refreshUser } = useAuth();
  const [quests, setQuests] = useState(null);
  const [claiming, setClaiming] = useState(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_daily_quests', { p_client_date: localDateStr() });
    if (!error) setQuests(data?.quests || []);
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const claim = async (q) => {
    setClaiming(q.key);
    try {
      const { data, error } = await supabase.rpc('claim_daily_quest', { p_key: q.key, p_client_date: localDateStr() });
      if (error) throw error;
      soundEngine.purchase();
      toast.success(`+${data.reward} gems · ${q.title}`);
      await Promise.all([load(), refreshUser()]);
    } catch (e) {
      toast.error(e?.message || 'Could not claim');
      load();
    } finally {
      setClaiming(null);
    }
  };

  if (!quests || quests.length === 0) return null;
  const done = quests.filter((q) => q.claimed).length;

  return (
    <section className="rounded-2xl bg-[var(--gm-card)] shadow-[var(--gm-shadow-card)] p-4" data-testid="daily-quests">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display font-extrabold text-[20px] text-[var(--gm-ink)] tracking-[-0.01em]">Daily quests</h3>
        <span className="font-label font-bold uppercase text-[12px] tracking-[0.08em] text-[var(--gm-muted)]">{done}/{quests.length} · resets at midnight</span>
      </div>
      <ul className="space-y-3">
        {quests.map((q) => {
          const art = ART[q.key] || 'bolt';
          const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
          const ready = q.complete && !q.claimed;
          return (
            <li key={q.key} className="flex items-center gap-3" data-testid={`quest-${q.key}`}>
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center flex-none ${q.claimed ? 'bg-[#D4F36B] text-[#2B3A06]' : 'bg-[var(--gm-badge)] text-[var(--gm-ink)]'}`}>
                {q.claimed ? <Check size={18} /> : <GameArt name={art} size={26} />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-[15px] font-sans font-bold truncate ${q.claimed ? 'text-[var(--gm-muted)]' : 'text-[var(--gm-ink)]'}`}>{q.title}</p>
                  <span className="font-label text-[12px] font-bold text-[var(--gm-muted)] tabular-nums flex-none">{Math.min(q.progress, q.target)}/{q.target}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--gm-track)] mt-1.5 overflow-hidden">
                  <motion.div className="h-full rounded-full bg-[#D4F36B]" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.4 }} />
                </div>
              </div>
              {ready ? (
                <button type="button" onClick={() => claim(q)} disabled={claiming === q.key}
                  className="flex-none h-8 px-3 rounded-full bg-[#D4F36B] text-[#2B3A06] text-xs font-bold flex items-center gap-1 disabled:opacity-50" data-testid={`claim-${q.key}`}>
                  {claiming === q.key ? '…' : <>Claim <GemIcon size={12} /> {q.reward}</>}
                </button>
              ) : (
                <span className={`flex-none flex items-center gap-1 text-xs font-bold ${q.claimed ? 'text-[var(--gm-muted)]' : 'text-[var(--gm-ink)]'}`}>
                  <GemIcon size={12} className="text-[#D4F36B]" /> {q.reward}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
