import { motion } from 'framer-motion';
import { reveal } from '../lib/motion';
import { useAuth } from '../contexts/AuthContext';
import { LevelIcon, Gem, Lock, Check, ChevronsUp } from '../components/icons';
import { LevelEmblem } from '../components/art';
import { RANKS, rankInfo, levelForXp, MAX_LEVEL, PRESTIGE_LEVEL } from '../data/levels';

const rgbArr = (hex) => {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};
const rgb = (hex) => rgbArr(hex).join(',');
// Ink that stays legible on a solid rank-color fill (dark ink on light tiles).
const inkOn = (hex) => {
  const [r, g, b] = rgbArr(hex).map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.52 ? '#14171A' : '#FFFFFF';
};

// Rank emblem — the hand-drawn badge for that rank (src/art/phaseArt.js).
// Locked ranks still show their real badge, greyed under a lock, so you can
// SEE what you're grinding for. Unrevealed prestige ranks stay a mystery.
function Emblem({ level, size = 60, locked = false, hidden = false }) {
  if (hidden) return <LevelEmblem level={level} size={size} locked />;
  return (
    <span className="relative inline-flex flex-none" style={{ width: size, height: size }}>
      <LevelEmblem level={level} size={size} style={locked ? { filter: 'grayscale(0.9)', opacity: 0.55 } : undefined} />
      {locked && (
        <span className="absolute -right-1 -bottom-1 w-6 h-6 rounded-full grid place-items-center bg-[color:var(--gm-ink)] text-[color:var(--gm-bg)]">
          <Lock className="w-3.5 h-3.5" />
        </span>
      )}
    </span>
  );
}

export default function LevelPage() {
  const { user } = useAuth();

  const currentXP = user?.current_xp || 0;
  const totalXP = user?.total_xp_all_time ?? currentXP;
  const currentLevel = user?.rank || levelForXp(currentXP);
  const info = rankInfo(currentLevel);
  const accent = info.color;
  const isMaxLevel = currentLevel >= MAX_LEVEL;
  const isPrestigeNow = currentLevel >= PRESTIGE_LEVEL;

  const nextInfo = isMaxLevel ? info : rankInfo(currentLevel + 1);
  const nextThreshold = isMaxLevel ? info.max_xp : nextInfo.min_xp;
  const xpProgress = isMaxLevel ? 100 : Math.min(Math.max(((currentXP - info.min_xp) / (nextThreshold - info.min_xp)) * 100, 0), 100);
  const xpRemaining = Math.max(0, nextThreshold - currentXP);
  const unlockedCount = currentLevel;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-8 animate-slide-up" data-testid="level-page">
      <style>{`
        @keyframes lv-sweep { 0%{ transform:translateX(-120%) } 100%{ transform:translateX(320%) } }
        @keyframes lv-rise { from{ opacity:0; transform:translateY(10px) } to{ opacity:1; transform:translateY(0) } }
        .lv-sweep { animation: lv-sweep 2.6s ease-in-out infinite; }
        .lv-rise { animation: lv-rise .45s cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce){ .lv-sweep,.lv-rise{ animation:none !important } }
      `}</style>

      {/* ── HERO: current rank ───────────────────────────────────────────── */}
      <div className="rounded-3xl p-6 mb-4"
        style={{ background: 'var(--gm-card)', border: '1px solid var(--gm-track)', boxShadow: 'var(--gm-shadow-card)' }}
        data-testid="current-level-card">
        <div className="flex items-center gap-5">
          <LevelEmblem level={currentLevel} size={128} className="-my-2" />
          <div className="min-w-0">
            <p className="font-label text-[12px] font-bold uppercase tracking-[0.16em] text-[color:var(--gm-muted)] mb-1.5 flex items-center gap-1.5">
              {isPrestigeNow && <ChevronsUp className="w-3 h-3" strokeWidth={2.5} style={{ color: accent }} />}
              {isPrestigeNow ? 'Prestige Rank' : 'Current Rank'}
            </p>
            <div className="flex items-baseline gap-2">
              <span className="font-label text-[14px] font-bold tracking-[0.1em] text-[color:var(--gm-muted)]">LVL</span>
              <h2 className="text-5xl font-display font-black text-[color:var(--gm-ink)] leading-none tracking-[-0.03em]" data-testid="current-level-display">
                {currentLevel}
              </h2>
            </div>
            <p className="font-display font-black text-xl mt-1.5 leading-none" style={{ color: accent }}>
              {info.name}
            </p>
            <p className="font-sans text-[15px] text-[color:var(--gm-muted)] mt-2 leading-snug max-w-xs">
              {info.tagline}
            </p>
          </div>
        </div>

        {/* XP meter (approved) */}
        <div className="mt-6" data-testid="level-xp-progress">
          <div className="flex justify-between items-end font-label text-[13px] font-bold uppercase tracking-[0.06em] mb-2">
            <span className="text-[color:var(--gm-ink)]">{currentXP.toLocaleString()} XP</span>
            <span className="text-[color:var(--gm-muted)]">{isMaxLevel ? 'MAX' : `${nextThreshold.toLocaleString()} XP`}</span>
          </div>
          <div className="relative h-3.5 rounded-full overflow-hidden" style={{ background: 'var(--gm-track)' }}>
            <motion.div className="h-full rounded-full relative overflow-hidden"
              initial={{ width: 0 }} animate={{ width: `${xpProgress}%` }} transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
              style={{ background: accent }} />
          </div>
          <div className="flex items-center justify-between gap-3 mt-2.5">
          <p className="font-sans text-sm text-[color:var(--gm-muted)]">
            {isMaxLevel ? (
              <span className="font-semibold" style={{ color: accent }}>You've reached Eternal — the final form. Legend.</span>
            ) : (
              <>
                <span className="font-bold text-[color:var(--gm-ink)]">{xpRemaining.toLocaleString()} XP</span>
                {' '}until <span className="font-semibold text-[color:var(--gm-ink)]">{nextInfo.name}</span>
              </>
            )}
          </p>
          {!isMaxLevel && (
            <span className="flex items-center gap-1.5 flex-none font-label text-[12px] font-bold text-[color:var(--gm-muted)]" data-testid="level-next-emblem">
              Next <LevelEmblem level={currentLevel + 1} size={40} />
            </span>
          )}
          </div>
        </div>
      </div>

      {/* ── STAT STRIP ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-3 mb-7">
        {[
          { label: 'Total XP', value: totalXP.toLocaleString(), bg: '#FFD25E', ink: '#4A3500' },
          { label: 'Ranks Unlocked', value: `${unlockedCount}/${MAX_LEVEL}`, bg: '#9DD3F7', ink: '#0B2E45' },
          { label: 'Tier', value: isPrestigeNow ? 'Prestige' : 'Standard', bg: '#F6B3CE', ink: '#4B1530' },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl p-3 text-center" style={{ background: s.bg, '--gm-ink': s.ink, '--gm-muted': `${s.ink}B3` }}>
            <p className="font-display font-black text-lg text-[color:var(--gm-ink)] leading-none truncate">{s.value}</p>
            <p className="font-label text-[11px] font-bold uppercase tracking-[0.08em] text-[color:var(--gm-muted)] mt-1.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── ROADMAP ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 mb-5">
        <LevelIcon className="w-4 h-4 text-[color:var(--gm-muted)]" />
        <h2 className="font-label text-[13px] font-bold uppercase tracking-[0.12em] text-[color:var(--gm-muted)]">The Climb</h2>
      </div>

      <div>
        {RANKS.map((level, idx) => {
          const isCurrent = level.level === currentLevel;
          const isCompleted = level.level < currentLevel;
          const isLocked = level.level > currentLevel;
          const isPrestige = level.level >= PRESTIGE_LEVEL;
          const revealed = !isPrestige || level.level <= currentLevel + 1;
          const c = rgb(level.color);
          const railAbove = level.level <= currentLevel;
          const firstPrestige = level.level === PRESTIGE_LEVEL;

          return (
            <motion.div key={level.level} {...reveal}>
              {firstPrestige && (
                <div className="flex items-center gap-3 my-5">
                  <span className="h-px flex-1" style={{ background: 'var(--gm-track)' }} />
                  <span className="font-label text-[12px] font-bold uppercase tracking-[0.18em] text-[color:var(--gm-muted)]">
                    Beyond Apex
                  </span>
                  <span className="h-px flex-1" style={{ background: 'var(--gm-track)' }} />
                </div>
              )}

              <div className="lv-rise flex items-stretch gap-3.5 mb-3" style={{ animationDelay: `${Math.min(idx, 12) * 35}ms` }}
                data-testid={`level-roadmap-${level.level}`}>
                {/* Node + rail */}
                <div className="relative flex flex-col items-center w-10 flex-shrink-0">
                  {idx !== 0 && (
                    <span className="absolute -top-3 h-3 w-[2px]"
                      style={{ background: railAbove ? level.color : 'var(--gm-track)' }} />
                  )}
                  <div className="relative w-10 h-10 rounded-xl grid place-items-center"
                    style={
                      isCompleted ? { background: level.color }
                      : isCurrent ? { background: `rgba(${c},0.14)`, border: `1.5px solid ${level.color}` }
                      : { background: 'var(--gm-badge)', border: '1px solid var(--gm-track)' }
                    }>
                    {isCompleted ? <Check className="w-5 h-5" strokeWidth={2.5} style={{ color: inkOn(level.color) }} />
                      : isCurrent ? <LevelEmblem level={level.level} size={34} />
                      : <Lock className="w-4 h-4 text-[color:var(--gm-muted)]" strokeWidth={2} />}
                  </div>
                  {idx !== RANKS.length - 1 && (
                    <span className="flex-1 w-[2px]"
                      style={{ background: isCompleted ? level.color : 'var(--gm-track)' }} />
                  )}
                </div>

                {/* Rank card */}
                <div className="flex-1 rounded-2xl p-4 relative"
                  style={{
                    background: 'var(--gm-card)',
                    border: isCurrent ? `1px solid rgba(${c},0.45)` : '1px solid transparent',
                    opacity: isLocked && !revealed ? 0.86 : 1,
                  }}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-label text-[12px] font-bold tracking-[0.08em]"
                          style={{ color: isLocked ? 'var(--gm-muted)' : level.color }}>
                          LVL {level.level}
                        </span>
                        <h3 className={`font-display font-black text-[17px] leading-none ${isLocked ? 'text-[color:var(--gm-muted)]' : 'text-[color:var(--gm-ink)]'}`}>
                          {revealed ? level.name : '? ? ? ?'}
                        </h3>
                        {isCurrent && (
                          <span className="font-label text-[11px] font-bold uppercase tracking-[0.08em] px-2 py-0.5 rounded-full"
                            style={{ background: level.color, color: inkOn(level.color) }}>
                            You
                          </span>
                        )}
                        {isPrestige && !isLocked && (
                          <span className="font-label text-[11px] font-bold uppercase tracking-[0.08em] px-2 py-0.5 rounded-full"
                            style={{ background: `rgba(${c},0.14)`, color: level.color }}>
                            Prestige
                          </span>
                        )}
                      </div>
                      <p className="font-sans text-[14px] mt-1.5 leading-snug text-[color:var(--gm-muted)]">
                        {revealed ? level.tagline : 'Locked beyond Apex — keep climbing to reveal.'}
                      </p>
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        <p className="font-label text-[12px] uppercase tracking-[0.04em] text-[color:var(--gm-muted)] opacity-80">
                          {level.min_xp.toLocaleString()} — {level.max_xp === 999999 ? 'MAX' : level.max_xp.toLocaleString()} XP
                        </p>
                        {level.level > 1 && (
                          <span className={`inline-flex items-center gap-1 font-label text-[12px] font-bold uppercase tracking-[0.04em] ${isLocked ? 'text-[color:var(--gm-ink)]' : 'text-[color:var(--gm-muted)]'}`}
                            data-testid={`level-reward-${level.level}`}>
                            {isLocked ? null : <Check className="w-3 h-3" />}<Gem className="w-3 h-3 text-[#D4F36B]" /> +{25 * level.level + 25}
                          </span>
                        )}
                      </div>
                    </div>
                    <Emblem level={level.level} size={isCurrent ? 72 : 60} locked={isLocked} hidden={!revealed} />
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
